// Presenta los importes de Mov. Servicios agrupados por empresa, mes y tipo de cuenta.
import { Fragment, useMemo, useState } from 'react'
import { Box, Card, Skeleton, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TableSortLabel, Typography } from '@mui/material'

const moneda = (value) => Number(value ?? 0).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const empresa = (fila) => fila.empresa?.nombre_comercial?.trim() || fila.empresa?.descripcion?.trim() || `Empresa ${fila.id_empresa}`
const mes = (periodo) => new Intl.DateTimeFormat('es-PE', { month: 'long' }).format(new Date(`${periodo}T00:00:00`))
const campos = ['debitomn', 'creditomn', 'debitome', 'creditome']
const sumar = (filas) => Object.fromEntries(campos.map((campo) => [campo, filas.reduce((total, fila) => total + Number(fila[campo] ?? 0), 0)]))
const importeSoles = (fila) => Number(fila.debitomn ?? 0) - Number(fila.creditomn ?? 0)
const importeME = (fila) => Number(fila.debitome ?? 0) - Number(fila.creditome ?? 0)

export default function MovSPPResumenTable({ filas, cargando, error }) {
  const [orden, setOrden] = useState({ campo: 'periodo', direccion: 'desc' })
  const filasValidas = Array.isArray(filas) ? filas.filter((fila) => fila && /^\d{4}-\d{2}/.test(String(fila.periodo ?? ''))) : []
  const columnas = [
    { key: 'empresa', label: 'Empresa' }, { key: 'anio', label: 'Año' }, { key: 'periodo', label: 'Mes' }, { key: 'tipo_cuenta', label: 'Tipo de cuenta' },
    { key: 'debitomn', label: 'Débito S/', numeric: true }, { key: 'creditomn', label: 'Crédito S/', numeric: true }, { key: 'importe_soles', label: 'Importe S/', numeric: true },
    { key: 'debitome', label: 'Débito ME', numeric: true }, { key: 'creditome', label: 'Crédito ME', numeric: true }, { key: 'importe_me', label: 'Importe ME', numeric: true },
  ]
  const filasOrdenadas = useMemo(() => [...filasValidas].sort((a, b) => {
    const factor = orden.direccion === 'asc' ? 1 : -1
    if (orden.campo === 'empresa') return empresa(a).localeCompare(empresa(b), 'es') * factor || String(a.periodo).localeCompare(String(b.periodo))
    if (orden.campo === 'anio') return (Number(String(a.periodo).slice(0, 4)) - Number(String(b.periodo).slice(0, 4))) * factor || String(a.periodo).localeCompare(String(b.periodo))
    if (orden.campo === 'tipo_cuenta') return String(a.tipo_cuenta ?? '').localeCompare(String(b.tipo_cuenta ?? ''), 'es') * factor || String(a.periodo).localeCompare(String(b.periodo))
    if (campos.includes(orden.campo)) return (Number(a[orden.campo] ?? 0) - Number(b[orden.campo] ?? 0)) * factor || String(a.periodo).localeCompare(String(b.periodo))
    if (orden.campo === 'importe_soles') return (importeSoles(a) - importeSoles(b)) * factor || String(a.periodo).localeCompare(String(b.periodo))
    if (orden.campo === 'importe_me') return (importeME(a) - importeME(b)) * factor || String(a.periodo).localeCompare(String(b.periodo))
    return String(a.periodo).localeCompare(String(b.periodo)) * factor || empresa(a).localeCompare(empresa(b), 'es')
  }), [filasValidas, orden])
  const cambiarOrden = (campo) => setOrden((actual) => ({ campo, direccion: actual.campo === campo && actual.direccion === 'desc' ? 'asc' : 'desc' }))
  const porAnio = new Map()
  filasOrdenadas.forEach((fila) => {
    const anio = String(fila.periodo).slice(0, 4)
    const porEmpresa = porAnio.get(anio) ?? new Map()
    porEmpresa.set(Number(fila.id_empresa), [...(porEmpresa.get(Number(fila.id_empresa)) ?? []), fila])
    porAnio.set(anio, porEmpresa)
  })

  return <Card className="tareo-table-card" variant="outlined" sx={{ display: 'flex', flex: '1 1 0%', minHeight: 0, flexDirection: 'column', overflow: 'hidden' }}>
    {error && <Box role="alert" sx={{ p: 1.5, color: 'error.main' }}>{error}</Box>}
    <TableContainer className="app-data-table" sx={{ flex: '1 1 0%', minHeight: 0, overflow: 'auto', scrollbarWidth: 'thin', scrollbarColor: 'var(--mui-palette-divider) transparent' }}>
      <Table stickyHeader size="small" className="tareo-table" sx={{ minWidth: 1450 }}>
        <TableHead><TableRow>{columnas.map((columna) => {
          const activo = orden.campo === columna.key
          return <TableCell key={columna.key} align={columna.numeric ? 'right' : 'left'} sortDirection={activo ? orden.direccion : false} aria-sort={activo ? (orden.direccion === 'asc' ? 'ascending' : 'descending') : 'none'} sx={{ whiteSpace: 'nowrap' }}>
            <TableSortLabel active={activo} direction={activo ? orden.direccion : 'desc'} onClick={() => cambiarOrden(columna.key)}>{columna.label}</TableSortLabel>
          </TableCell>
        })}</TableRow></TableHead>
        <TableBody>
          {cargando && Array.from({ length: 6 }, (_, index) => <TableRow key={`skeleton-${index}`}>{columnas.map((columna) => <TableCell key={columna.key} align={columna.numeric ? 'right' : 'left'}><Skeleton animation="wave" variant="text" width={columna.numeric ? '55%' : '75%'} sx={{ ml: columna.numeric ? 'auto' : 0 }} /></TableCell>)}</TableRow>)}
          {!cargando && !filasOrdenadas.length && <TableRow><TableCell colSpan={columnas.length} align="center" sx={{ py: 6 }}><Typography color="text.secondary">No hay importes para resumir en el periodo seleccionado.</Typography></TableCell></TableRow>}
          {!cargando && [...porAnio.entries()].map(([anio, empresas]) => <Fragment key={anio}>
            {[...empresas.entries()].map(([idEmpresa, filasEmpresa]) => {
              const totales = sumar(filasEmpresa)
              return <Fragment key={`${anio}-${idEmpresa}`}>
              {filasEmpresa.map((fila) => <TableRow hover className="tareo-row-hover" key={`${fila.id_empresa}-${fila.periodo}-${fila.id_tipo_cuenta ?? 'null'}`}>
                <TableCell>{empresa(fila)}</TableCell><TableCell>{anio}</TableCell><TableCell sx={{ textTransform: 'capitalize' }}>{mes(fila.periodo)}</TableCell><TableCell>{fila.tipo_cuenta}</TableCell>
                <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{moneda(fila.debitomn)}</TableCell><TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{moneda(fila.creditomn)}</TableCell><TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums', fontWeight: 600 }}>{moneda(importeSoles(fila))}</TableCell>
                <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{moneda(fila.debitome)}</TableCell><TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{moneda(fila.creditome)}</TableCell><TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums', fontWeight: 600 }}>{moneda(importeME(fila))}</TableCell>
              </TableRow>)}
              <TableRow sx={{ bgcolor: 'action.hover' }}>
                <TableCell colSpan={4} sx={{ fontWeight: 700 }}>Total anual · {empresa(filasEmpresa[0])} · {anio}</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{moneda(totales.debitomn)}</TableCell><TableCell align="right" sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{moneda(totales.creditomn)}</TableCell><TableCell align="right" sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{moneda(totales.debitomn - totales.creditomn)}</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{moneda(totales.debitome)}</TableCell><TableCell align="right" sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{moneda(totales.creditome)}</TableCell><TableCell align="right" sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{moneda(totales.debitome - totales.creditome)}</TableCell>
              </TableRow>
            </Fragment>
            })}
          </Fragment>)}
        </TableBody>
      </Table>
    </TableContainer>
  </Card>
}
