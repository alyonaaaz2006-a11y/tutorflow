import {createTheme} from '@mui/material/styles';

// Target design values agreed in DESIGN.md. Shared by MUI and the calendar CSS.
export const colors = {
 primary:'#6D28D9', primaryHover:'#5B21B6', primarySoft:'#F3EDFF', onPrimary:'#FFFFFF',
 background:'#F5F4FA', edgeStart:'#EFE6FF', edgeEnd:'#F1EBFF', surface:'#FFFFFF', workspace:'#EEF1F8',
 text:'#2D2646', textMuted:'#656579', border:'#DFE2EB', inputBorder:'#858394', grid:'#E9EBF2',
 plannedBackground:'#EDF2FF', plannedText:'#294B9B', plannedMarker:'#5575C5',
 unpaidBackground:'#FFF0F2', unpaidText:'#A72842', unpaidMarker:'#CC3B57',
 paidBackground:'#E9F7EF', paidText:'#1F6B45', paidMarker:'#2F8656',
};
export const designCssVariables = Object.fromEntries(
 Object.entries(colors).map(([key,value])=>[`--tf-${key.replace(/[A-Z]/g,char=>`-${char.toLowerCase()}`)}`,value]),
);
const focus = {outline:`2px solid ${colors.primary}`,outlineOffset:2};
const theme = createTheme({
 palette:{
  primary:{main:colors.primary,dark:colors.primaryHover,contrastText:colors.onPrimary},
  error:{main:colors.unpaidText}, success:{main:colors.paidText},
  text:{primary:colors.text,secondary:colors.textMuted},
  background:{default:colors.background,paper:colors.surface}, divider:colors.border,
 },
 typography:{
  fontFamily:'system-ui, -apple-system, sans-serif',fontSize:14,
  body1:{fontSize:14,lineHeight:1.5,fontWeight:400},
  body2:{fontSize:12,lineHeight:1.5,fontWeight:400},
  caption:{fontSize:12,lineHeight:1.5},
  button:{fontSize:14,lineHeight:1.4,textTransform:'none',fontWeight:600},
  h6:{fontSize:20,lineHeight:1.4,fontWeight:600},
 },
 shape:{borderRadius:12},
 components:{
  MuiButton:{defaultProps:{variant:'outlined',size:'small',disableElevation:true},styleOverrides:{root:{borderRadius:9999,minHeight:44,padding:'10px 18px',whiteSpace:'nowrap','&.Mui-focusVisible':focus},outlined:{backgroundColor:colors.surface}}},
  MuiIconButton:{styleOverrides:{root:{border:`1px solid ${colors.border}`,borderRadius:9999,width:44,height:44,fontSize:20,backgroundColor:colors.surface,color:colors.primary,'&.Mui-focusVisible':focus}}},
  MuiTextField:{defaultProps:{size:'small',fullWidth:true}},
  MuiInputLabel:{defaultProps:{shrink:true},styleOverrides:{root:{fontWeight:400}}},
  MuiOutlinedInput:{defaultProps:{notched:true},styleOverrides:{root:{height:44,backgroundColor:colors.surface,borderRadius:12,'&:hover .MuiOutlinedInput-notchedOutline':{borderColor:colors.textMuted},'&.Mui-focused .MuiOutlinedInput-notchedOutline':{borderColor:colors.primary,borderWidth:2},'&.Mui-error .MuiOutlinedInput-notchedOutline':{borderColor:colors.unpaidText}},input:{padding:'10px 14px',fontSize:14,lineHeight:1.5},notchedOutline:{borderColor:colors.inputBorder}}},
  MuiSelect:{styleOverrides:{select:{paddingTop:10,paddingBottom:10}}},
  MuiCheckbox:{defaultProps:{size:'small'},styleOverrides:{root:{padding:12,'&.Mui-focusVisible':focus}}},
  MuiFormControlLabel:{styleOverrides:{label:{fontSize:14},root:{marginLeft:-12,marginRight:8}}},
  MuiToggleButtonGroup:{styleOverrides:{root:{borderRadius:9999}}},
  MuiToggleButton:{styleOverrides:{root:{borderRadius:9999,textTransform:'none',fontSize:14,fontWeight:600,minHeight:44,padding:'10px 16px',borderColor:colors.border,backgroundColor:colors.surface,color:colors.textMuted,'&.Mui-selected':{backgroundColor:colors.primarySoft,color:colors.primary,'&:hover':{backgroundColor:colors.primarySoft}},'&.Mui-focusVisible':focus}}},
  MuiCard:{styleOverrides:{root:{borderRadius:24,borderColor:colors.border,boxShadow:'none',backgroundColor:colors.surface}}},
  MuiDialog:{styleOverrides:{paper:{borderRadius:24,boxShadow:'0 16px 48px rgba(45, 38, 70, 0.14)'}}},
  MuiDialogTitle:{styleOverrides:{root:{fontSize:20,lineHeight:1.4,fontWeight:600,padding:'24px 24px 16px'}}},
  MuiDialogContent:{styleOverrides:{root:{padding:'8px 24px 24px'}}},
  MuiDialogActions:{styleOverrides:{root:{padding:'0 24px 24px',gap:8,flexWrap:'wrap'}}},
  MuiAlert:{styleOverrides:{root:{borderRadius:12,fontSize:14},standardError:{backgroundColor:colors.unpaidBackground,color:colors.unpaidText}}},
 },
});
export default theme;
