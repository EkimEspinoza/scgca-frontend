// Muestra el resumen y confirma una importación incremental de proveedores.
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, Typography } from '@mui/material'

export default function ProveedorImportDialog({ vista, importando, onClose, onConfirmar }) {
  if (!vista) return null
  const { nombreArchivo, filasLeidas, filasNuevas, repetidos, invalidas, observaciones } = vista
  return <Dialog open fullWidth maxWidth="sm" onClose={importando ? undefined : onClose} aria-labelledby="proveedor-import-title">
    <DialogTitle id="proveedor-import-title">Importar proveedores desde Excel</DialogTitle>
    <DialogContent dividers>
      <Stack spacing={1.5}>
        <Typography variant="body2" color="text.secondary" noWrap title={nombreArchivo}>{nombreArchivo}</Typography>
        <Alert severity="info">
          {filasLeidas} filas leídas. Se registrarán {filasNuevas.length} proveedores nuevos y se omitirán {repetidos} por RUC repetido. Los nombres ya registrados no se modificarán.
        </Alert>
        {invalidas > 0 && <Alert severity="warning">{invalidas} filas se omitirán porque su RUC no tiene 11 dígitos o falta el nombre.</Alert>}
        {observaciones.length > 0 && <Alert severity="warning"><Stack spacing={0.25}>{observaciones.map((texto) => <Typography key={texto} variant="caption">{texto}</Typography>)}</Stack></Alert>}
        {filasNuevas.length === 0 && <Alert severity="warning">No hay proveedores nuevos para registrar.</Alert>}
      </Stack>
    </DialogContent>
    <DialogActions>
      <Button onClick={onClose} disabled={importando}>Cancelar</Button>
      <Button variant="contained" onClick={onConfirmar} disabled={importando || filasNuevas.length === 0}>
        {importando ? 'Importando…' : 'Registrar ' + filasNuevas.length + ' nuevos'}
      </Button>
    </DialogActions>
  </Dialog>
}
