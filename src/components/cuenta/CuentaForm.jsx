// Presenta el formulario para crear o editar una cuenta.
import { AccountBalanceWalletOutlined, Close as CloseIcon, Save } from '@mui/icons-material'
import { Alert, Autocomplete, Box, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, TextField, Typography } from '@mui/material'

export default function CuentaForm({ open, modoEdicion, formulario, empresas, comparativos, erroresFormulario, guardando, onClose, onChange, onCatalogChange, onSubmit }) {
  const empresa = empresas.find((item) => String(item.id_empresa) === String(formulario.Id_Empresa)) ?? null
  const comparativo = comparativos.find((item) => String(item.Id_Cuenta_Comparativo) === String(formulario.Id_Cuenta_Comparativo)) ?? null
  const empresasOpciones = empresas.filter((item) => Number(item.estado) === 1 || item.id_empresa === empresa?.id_empresa)
  const comparativosOpciones = comparativos.filter((item) => Number(item.estado) === 1 || item.Id_Cuenta_Comparativo === comparativo?.Id_Cuenta_Comparativo)

  return <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
    <DialogTitle sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 2, pb: 1.5 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
        <Box sx={{ width: 42, height: 42, flexShrink: 0, display: 'grid', placeItems: 'center', borderRadius: 2, color: 'primary.main', bgcolor: 'action.hover' }}><AccountBalanceWalletOutlined /></Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h6" fontWeight={700}>{modoEdicion ? 'Editar Cuenta' : 'Nueva Cuenta'}</Typography>
          <Typography variant="body2" color="text.secondary">Completa los datos contables y su cuenta comparativo.</Typography>
        </Box>
      </Box>
      <IconButton onClick={onClose} disabled={guardando} size="small" aria-label="Cerrar formulario"><CloseIcon /></IconButton>
    </DialogTitle>
    <DialogContent sx={{ pt: 1 }}>
      <Box sx={{ display: 'grid', gap: 2.25, pt: 0.5 }}>
        <Box>
          <Typography variant="subtitle2" fontWeight={700}>Identificación de la cuenta</Typography>
          <Typography variant="caption" color="text.secondary">Selecciona la empresa e ingresa el código contable.</Typography>
        </Box>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
          <Autocomplete
            options={empresasOpciones}
            value={empresa}
            getOptionLabel={(item) => item ? item.nombre_comercial || item.descripcion || `Empresa ${item.id_empresa}` : ''}
            isOptionEqualToValue={(option, value) => option.id_empresa === value.id_empresa}
            onChange={(_event, value) => onCatalogChange({ target: { name: 'Id_Empresa', value: value ? String(value.id_empresa) : '' } })}
            disabled={guardando}
            renderInput={(params) => <TextField {...params} label="Empresa" required error={Boolean(erroresFormulario.Id_Empresa)} helperText={erroresFormulario.Id_Empresa} />}
          />
          <TextField label="Cuenta" name="CUENTA" value={formulario.CUENTA} onChange={onChange} slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: 10 } }} error={Boolean(erroresFormulario.CUENTA)} helperText={erroresFormulario.CUENTA || 'Código contable de la empresa.'} required disabled={guardando} />
        </Box>
        <Box>
          <Typography variant="subtitle2" fontWeight={700}>Clasificación y descripción</Typography>
          <Typography variant="caption" color="text.secondary">Relaciona la cuenta con su comparativo y define el nombre que se mostrará.</Typography>
        </Box>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
          <Autocomplete
            options={comparativosOpciones}
            value={comparativo}
            getOptionLabel={(item) => item ? `${item.Id_Cuenta_Comparativo} · ${item.Des_Cuenta_Comparativo}` : ''}
            isOptionEqualToValue={(option, value) => option.Id_Cuenta_Comparativo === value.Id_Cuenta_Comparativo}
            onChange={(_event, value) => onCatalogChange({ target: { name: 'Id_Cuenta_Comparativo', value: value ? String(value.Id_Cuenta_Comparativo) : '' } })}
            disabled={guardando}
            renderInput={(params) => <TextField {...params} label="Cuenta Comparativo" required error={Boolean(erroresFormulario.Id_Cuenta_Comparativo)} helperText={erroresFormulario.Id_Cuenta_Comparativo || 'Selecciona su categoría de comparación.'} />}
            sx={{ gridColumn: { sm: '1 / -1' } }}
          />
          <TextField label="Descripción" name="DESCRIPCION_CUENTA" value={formulario.DESCRIPCION_CUENTA} onChange={onChange} slotProps={{ htmlInput: { maxLength: 250 } }} error={Boolean(erroresFormulario.DESCRIPCION_CUENTA)} helperText={erroresFormulario.DESCRIPCION_CUENTA || (modoEdicion ? 'Descripción de la cuenta.' : 'Se guardará con el número de cuenta entre paréntesis.')} required disabled={guardando} sx={{ gridColumn: { sm: '1 / -1' } }} />
        </Box>
        <Alert severity="info" variant="outlined" sx={{ borderRadius: 2, alignItems: 'center', '& .MuiAlert-message': { py: 0.25 } }}>
          {modoEdicion
            ? 'La Cuenta PK se genera con el código de empresa y la cuenta. Al cambiar cualquiera de esos datos, se actualizará automáticamente.'
            : 'La Cuenta PK se genera con el código de empresa y la cuenta. Al crear, el número de cuenta se agrega al final de la descripción.'}
        </Alert>
      </Box>
    </DialogContent>
    <DialogActions sx={{ px: 3, pb: 2.5, pt: 1.5 }}>
      <Button onClick={onClose} disabled={guardando} startIcon={<CloseIcon />} sx={{ textTransform: 'none' }}>Cancelar</Button>
      <Button variant="contained" onClick={onSubmit} disabled={guardando} startIcon={guardando ? <CircularProgress size={18} color="inherit" /> : <Save />} sx={{ textTransform: 'none', minWidth: 180 }}>{guardando ? 'Guardando…' : modoEdicion ? 'Guardar cambios' : 'Crear Cuenta'}</Button>
    </DialogActions>
  </Dialog>
}
