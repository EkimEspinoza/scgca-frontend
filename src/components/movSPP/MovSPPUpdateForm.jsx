// Permite revisar y actualizar los campos de un movimiento de Servicios.
import { useEffect, useState } from 'react'
import { Alert, Autocomplete, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, FormControl, InputLabel, MenuItem, Select, TextField } from '@mui/material'
import { obtenerCatalogosCentroCostoMovSpp } from '../../services/movSPPService'

const campos = [
  { name: 'fecha', label: 'Fecha', type: 'date', bloqueado: true },
  { name: 'nro_asiento', label: 'Nro. asiento', bloqueado: true },
  { name: 'modulo', label: 'Módulo', bloqueado: true },
  { name: 'documento', label: 'Documento', bloqueado: true },
  { name: 'debitomn', label: 'Débito MN', numeric: true, bloqueado: true },
  { name: 'creditomn', label: 'Crédito MN', numeric: true, bloqueado: true },
  { name: 'debitome', label: 'Débito ME', numeric: true, bloqueado: true },
  { name: 'creditome', label: 'Crédito ME', numeric: true, bloqueado: true },
  { name: 'glosa', label: 'Glosa', multiline: true },
  { name: 'observacion', label: 'Observación', multiline: true },
]

function valoresIniciales(registro) {
  const valores = Object.fromEntries(campos.map(({ name, type }) => [name, type === 'date' ? String(registro?.[name] ?? '').slice(0, 10) : registro?.[name] ?? '']))
  return {
    ...valores,
    cod_cuenta: registro?.cod_cuenta ?? '',
    cuenta_pk: registro?.cuenta_pk ?? '',
    ruc_proveedor: registro?.ruc_proveedor ?? '',
    cod_empresa: registro?.cod_empresa ?? '',
    cod_centrocosto: registro?.cod_centrocosto ?? '',
    cod_cc_pk: registro?.cod_cc_pk ?? '',
    etapa_costo: registro?.etapa_costo ?? '',
  }
}

function esInversionCampo(tipo) {
  const descripcion = String(tipo?.des_tip_cc ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase()
  return descripcion.includes('INVERSION') && descripcion.includes('CAMPO')
}

export default function MovSPPUpdateForm({ registro, guardando, onClose, onGuardar }) {
  const [formulario, setFormulario] = useState(() => valoresIniciales(registro))
  const [catalogos, setCatalogos] = useState({ empresas: [], cuentas: [], tipos: [], centros: [], etapas: [], proveedores: [] })
  const [cargandoCatalogos, setCargandoCatalogos] = useState(false)
  const [errorCatalogos, setErrorCatalogos] = useState('')
  const [tipoCentroId, setTipoCentroId] = useState('')
  useEffect(() => {
    setFormulario(valoresIniciales(registro))
    setTipoCentroId('')
    if (!registro) return undefined
    let vigente = true
    setCargandoCatalogos(true)
    setErrorCatalogos('')
    obtenerCatalogosCentroCostoMovSpp()
      .then((datos) => {
        if (!vigente) return
        setCatalogos(datos)
        const centro = datos.centros.find((item) => Number(item.cod_cc_pk) === Number(registro.cod_cc_pk))
        setTipoCentroId(centro ? String(centro.id_tip_cc) : '')
      })
      .catch((error) => { if (vigente) setErrorCatalogos(error?.message || 'No se pudieron cargar los catálogos.') })
      .finally(() => { if (vigente) setCargandoCatalogos(false) })
    return () => { vigente = false }
  }, [registro])
  if (!registro) return null
  const cambiar = (event) => setFormulario((actual) => ({ ...actual, [event.target.name]: event.target.value }))
  const empresaSeleccionada = catalogos.empresas.find((item) => Number(item.id_empresa) === Number(formulario.cod_empresa)) ?? null
  const tipoSeleccionado = catalogos.tipos.find((item) => String(item.id_tip_cc) === String(tipoCentroId)) ?? null
  const centrosDisponibles = catalogos.centros.filter((centro) =>
    (!formulario.cod_empresa || Number(centro.id_empresa) === Number(formulario.cod_empresa))
    && (!tipoCentroId || String(centro.id_tip_cc) === String(tipoCentroId)))
  const centroSeleccionado = centrosDisponibles.find((item) => Number(item.cod_cc_pk) === Number(formulario.cod_cc_pk))
    ?? (formulario.cod_cc_pk ? { cod_cc_pk: formulario.cod_cc_pk, id_empresa: formulario.cod_empresa, id_tip_cc: tipoCentroId, cod_cc: formulario.cod_centrocosto, desc_cc: registro.centro_costo_descripcion ?? '' } : null)
  const etapaHabilitada = esInversionCampo(tipoSeleccionado)
  const guardar = async (event) => {
    event.preventDefault()
    const editables = Object.fromEntries(campos.filter((campo) => !campo.bloqueado).map(({ name }) => [name, formulario[name]]))
    editables.cod_empresa = Number(formulario.cod_empresa)
    editables.cod_cuenta = formulario.cod_cuenta === '' ? null : Number(formulario.cod_cuenta)
    editables.cuenta_pk = formulario.cuenta_pk === '' ? null : Number(formulario.cuenta_pk)
    editables.ruc_proveedor = formulario.ruc_proveedor === '' ? null : Number(formulario.ruc_proveedor)
    editables.cod_centrocosto = formulario.cod_centrocosto === '' ? null : Number(formulario.cod_centrocosto)
    editables.cod_cc_pk = formulario.cod_cc_pk === '' ? null : Number(formulario.cod_cc_pk)
    if (etapaHabilitada) editables.etapa_costo = formulario.etapa_costo === '' ? null : Number(formulario.etapa_costo)
    await onGuardar(editables)
  }
  return (
    <Dialog open fullWidth maxWidth="lg" onClose={guardando ? undefined : onClose}>
      <form onSubmit={guardar}>
        <DialogTitle>Actualizar movimiento de Servicios</DialogTitle>
        <DialogContent dividers>
          {errorCatalogos && <Alert severity="error" sx={{ mb: 1.5 }}>{errorCatalogos}</Alert>}
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' }, gap: 1.5 }}>
            <FormControl size="small" fullWidth>
              <InputLabel id="mov-spp-empresa-label">Empresa</InputLabel>
              <Select
                labelId="mov-spp-empresa-label" label="Empresa" value={empresaSeleccionada ? String(empresaSeleccionada.id_empresa) : ''}
                onChange={(event) => setFormulario((actual) => ({ ...actual, cod_empresa: event.target.value, cod_cuenta: '', cuenta_pk: '', cod_centrocosto: '', cod_cc_pk: '', etapa_costo: '' }))}
                disabled={cargandoCatalogos || guardando}
              >
                {catalogos.empresas.map((empresa) => <MenuItem key={empresa.id_empresa} value={String(empresa.id_empresa)}>{empresa.nombre_comercial || empresa.descripcion}</MenuItem>)}
              </Select>
            </FormControl>
            <Autocomplete
              size="small" options={catalogos.tipos} value={tipoSeleccionado}
              onChange={(_event, tipo) => {
                setTipoCentroId(tipo ? String(tipo.id_tip_cc) : '')
                setFormulario((actual) => ({ ...actual, cod_centrocosto: '', cod_cc_pk: '', etapa_costo: '' }))
              }}
              getOptionLabel={(tipo) => tipo?.des_tip_cc ?? ''}
              isOptionEqualToValue={(option, value) => String(option.id_tip_cc) === String(value.id_tip_cc)}
              loading={cargandoCatalogos} disabled={cargandoCatalogos || guardando || !formulario.cod_empresa}
              renderInput={(params) => <TextField {...params} label="Tipo de centro de costo" placeholder="Buscar tipo" />}
            />
            <Autocomplete
              size="small" options={centrosDisponibles} value={centroSeleccionado}
              onChange={(_event, centro) => {
                setTipoCentroId(centro ? String(centro.id_tip_cc) : '')
                setFormulario((actual) => ({ ...actual, cod_centrocosto: centro?.cod_cc ?? '', cod_cc_pk: centro?.cod_cc_pk ?? '', etapa_costo: centro && esInversionCampo(catalogos.tipos.find((tipo) => Number(tipo.id_tip_cc) === Number(centro.id_tip_cc))) ? actual.etapa_costo : '' }))
              }}
              getOptionLabel={(centro) => centro?.desc_cc ?? ''}
              isOptionEqualToValue={(option, value) => Number(option.cod_cc_pk) === Number(value.cod_cc_pk)}
              loading={cargandoCatalogos} disabled={cargandoCatalogos || guardando || !formulario.cod_empresa || !tipoCentroId}
              renderInput={(params) => <TextField {...params} label="Centro de costo" placeholder="Buscar por descripción" />}
            />
            <Autocomplete
              size="small" options={catalogos.cuentas.filter((cuenta) => Number(cuenta.Id_Empresa) === Number(formulario.cod_empresa))}
              value={catalogos.cuentas.find((cuenta) => String(cuenta.CUENTA_PK) === String(formulario.cuenta_pk)) ?? null}
              onChange={(_event, cuenta) => setFormulario((actual) => ({ ...actual, cod_cuenta: cuenta?.CUENTA ?? '', cuenta_pk: cuenta?.CUENTA_PK ?? '' }))}
              getOptionLabel={(cuenta) => cuenta?.DESCRIPCION_CUENTA ?? ''}
              isOptionEqualToValue={(option, value) => String(option.CUENTA_PK) === String(value.CUENTA_PK)}
              loading={cargandoCatalogos} disabled={cargandoCatalogos || guardando || !formulario.cod_empresa}
              renderInput={(params) => <TextField {...params} label="Cuenta" placeholder="Buscar por descripción" />}
            />
            <Autocomplete
              size="small" options={catalogos.proveedores}
              value={catalogos.proveedores.find((proveedor) => String(proveedor.RUC) === String(formulario.ruc_proveedor)) ?? null}
              onChange={(_event, proveedor) => setFormulario((actual) => ({ ...actual, ruc_proveedor: proveedor?.RUC ?? '' }))}
              getOptionLabel={(proveedor) => proveedor?.NOMBRE_PROVEEDOR ?? ''}
              isOptionEqualToValue={(option, value) => String(option.RUC) === String(value.RUC)}
              loading={cargandoCatalogos} disabled
              renderInput={(params) => <TextField {...params} label="Proveedor" placeholder="Buscar por descripción" />}
            />
            <Autocomplete
              size="small" options={catalogos.etapas.filter((etapa) => etapa.estado === true || Number(etapa.estado) === 1)}
              value={catalogos.etapas.find((etapa) => Number(etapa.cod_etapa) === Number(formulario.etapa_costo)) ?? null}
              onChange={(_event, etapa) => setFormulario((actual) => ({ ...actual, etapa_costo: etapa?.cod_etapa ?? '' }))}
              getOptionLabel={(etapa) => etapa?.etapa_costo ?? ''}
              isOptionEqualToValue={(option, value) => Number(option.cod_etapa) === Number(value.cod_etapa)}
              loading={cargandoCatalogos} disabled={cargandoCatalogos || guardando || !etapaHabilitada}
              renderInput={(params) => <TextField {...params} label="Etapa de costo" placeholder={etapaHabilitada ? 'Buscar etapa' : 'Solo para inversión de campo'} />}
            />
            {campos.map((campo) => <TextField
              key={campo.name} size="small" fullWidth name={campo.name} label={campo.label}
              type={campo.type ?? (campo.numeric ? 'number' : 'text')}
              value={formulario[campo.name]} onChange={cambiar} multiline={campo.multiline} disabled={campo.bloqueado}
              minRows={campo.multiline ? 2 : undefined}
              slotProps={{ inputLabel: { shrink: campo.type === 'date' ? true : undefined }, htmlInput: campo.numeric ? { step: 'any' } : undefined }}
            />)}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} disabled={guardando}>Cancelar</Button>
          <Button type="submit" variant="contained" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar cambios'}</Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
