// Permite registrar un nuevo proveedor con RUC único de 11 dígitos.
import { Dialog, DialogActions, DialogContent, DialogTitle, Button, TextField } from '@mui/material'

export default function ProveedorForm({ open, formulario, erroresFormulario, guardando, onClose, onChange, onSubmit }) {
  return <Dialog open={open} onClose={guardando ? undefined : onClose} fullWidth maxWidth="sm" aria-labelledby="proveedor-form-title">
    <DialogTitle id="proveedor-form-title">Nuevo proveedor</DialogTitle>
    <DialogContent dividers>
      <TextField autoFocus fullWidth margin="normal" label="RUC" name="RUC" value={formulario.RUC} onChange={onChange} error={Boolean(erroresFormulario.RUC)} helperText={erroresFormulario.RUC || 'Ingresa 11 dígitos.'} inputProps={{ inputMode: 'numeric', maxLength: 11 }} />
      <TextField fullWidth margin="normal" label="Nombre del proveedor" name="NOMBRE_PROVEEDOR" value={formulario.NOMBRE_PROVEEDOR} onChange={onChange} error={Boolean(erroresFormulario.NOMBRE_PROVEEDOR)} helperText={erroresFormulario.NOMBRE_PROVEEDOR} />
    </DialogContent>
    <DialogActions>
      <Button onClick={onClose} disabled={guardando}>Cancelar</Button>
      <Button variant="contained" onClick={onSubmit} disabled={guardando}>{guardando ? 'Guardando…' : 'Crear proveedor'}</Button>
    </DialogActions>
  </Dialog>
}
