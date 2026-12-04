// Confirma el resumen del archivo antes de cargar Mov. Servicios.
import { Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material'
import { UploadFile } from '@mui/icons-material'

export default function MovSPPForm({ archivo, importando, progreso, onClose, onConfirmar }) {
  if (!archivo) return null
  return (
    <Dialog open={Boolean(archivo)} onClose={importando ? undefined : onClose} fullWidth maxWidth="sm">
      <DialogTitle>Importar movimientos de Servicios</DialogTitle>
      <DialogContent dividers>
        <Typography variant="body2" sx={{ mb: 1 }}>{archivo.nombre}</Typography>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1, mb: 1.5 }}>
          <Alert severity="info">{archivo.total.toLocaleString('es-PE')} filas leídas.</Alert>
          <Alert severity={archivo.duplicados ? 'warning' : 'success'}>{archivo.duplicados.toLocaleString('es-PE')} filas idénticas detectadas en el archivo; se enviarán a Pendientes.</Alert>
        </Box>
        <Typography variant="subtitle2" sx={{ mb: 0.75 }}>Empresas encontradas</Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, mb: 1.5 }}>
          {archivo.empresas.map((empresa) => <Chip key={empresa.id_empresa} size="small" label={empresa.nombre_comercial || empresa.descripcion || `Empresa ${empresa.id_empresa}`} />)}
        </Box>
        <Typography variant="subtitle2" sx={{ mb: 0.75 }}>Periodos detectados</Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
          {archivo.periodos.slice(0, 20).map((periodo) => <Chip key={periodo} size="small" variant="outlined" label={periodo} />)}
          {archivo.periodos.length > 20 && <Chip size="small" label={`+${archivo.periodos.length - 20} más`} />}
        </Box>
        {importando && <Typography variant="caption" display="block" sx={{ mt: 1.5 }}>Guardando en proceso: {progreso.actual.toLocaleString('es-PE')} de {progreso.total.toLocaleString('es-PE')} filas.</Typography>}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={importando}>Cancelar</Button>
        <Button variant="contained" startIcon={<UploadFile />} onClick={onConfirmar} disabled={importando}>
          {importando ? 'Importando…' : `Importar ${archivo.total.toLocaleString('es-PE')} filas`}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
