
import type { CncCode } from '../types';

export const gCodes: CncCode[] = [
  { label: 'G00', documentation: 'Rapid Traverse: Moves the tool at maximum speed. Used for non-cutting movements.', insertText: 'G00 X${1:0} Z${2:0}' },
  { label: 'G01', documentation: 'Linear Interpolation: Moves the tool in a straight line at a specified feed rate. Used for cutting.', insertText: 'G01 X${1:0} Z${2:0} F${3:0.005}' },
  { label: 'G02', documentation: 'Circular Interpolation (Clockwise)', insertText: 'G02 X${1:0} Z${2:0} I${3:0} K${4:0} F${5:0.005}' },
  { label: 'G03', documentation: 'Circular Interpolation (Counter-Clockwise)', insertText: 'G03 X${1:0} Z${2:0} I${3:0} K${4:0} F${5:0.005}' },
  { label: 'G04', documentation: 'Dwell: Pauses program execution for a specified time.', insertText: 'G04 P${1:1000}' },
  { label: 'G20', documentation: 'Input in Inches', insertText: 'G20' },
  { label: 'G21', documentation: 'Input in Millimeters', insertText: 'G21' },
  { label: 'G28', documentation: 'Return to Reference Point (Home)', insertText: 'G28 U0 W0' },
  { label: 'G40', documentation: 'Cutter Compensation Cancel', insertText: 'G40' },
  { label: 'G41', documentation: 'Cutter Compensation Left', insertText: 'G41' },
  { label: 'G42', documentation: 'Cutter Compensation Right', insertText: 'G42' },
  { label: 'G50', documentation: 'Spindle Speed Clamp', insertText: 'G50 S${1:4000}' },
  { label: 'G71', documentation: 'Stock Removal in Turning (Roughing Cycle)', insertText: 'G71 U${1:0.05} R${2:0.02}' },
  { label: 'G76', documentation: 'Threading Cycle', insertText: 'G76 P${1:010060} Q${2:0.01} R${3:0.005}\nG76 X${4:0.45} Z${5:-1.0} P${6:300} Q${7:50} F${8:0.05}' },
  { label: 'G96', documentation: 'Constant Surface Speed Control', insertText: 'G96 S${1:500}' },
  { label: 'G97', documentation: 'Constant Spindle Speed (RPM)', insertText: 'G97 S${1:3000}' },
  { label: 'G98', documentation: 'Feed Per Minute', insertText: 'G98' },
  { label: 'G99', documentation: 'Feed Per Revolution', insertText: 'G99' },
  // Citizen Specific
  { label: 'G600', documentation: 'Headstock Rapid Traverse (Citizen)', insertText: 'G600' },
  { label: 'G650', documentation: 'Milling Mode Cancel (Citizen)', insertText: 'G650' },
  { label: 'G682', documentation: 'Cylindrical Interpolation (Citizen)', insertText: 'G682 U${1:0} Z${2:0} F${3:0.005}' },
];

export const mCodes: CncCode[] = [
  { label: 'M00', documentation: 'Program Stop', insertText: 'M00' },
  { label: 'M01', documentation: 'Optional Program Stop', insertText: 'M01' },
  { label: 'M02', documentation: 'End of Program', insertText: 'M02' },
  { label: 'M03', documentation: 'Spindle On (Clockwise)', insertText: 'M03 S${1:3000}' },
  { label: 'M04', documentation: 'Spindle On (Counter-Clockwise)', insertText: 'M04 S${1:3000}' },
  { label: 'M05', documentation: 'Spindle Stop', insertText: 'M05' },
  { label: 'M08', documentation: 'Coolant On', insertText: 'M08' },
  { label: 'M09', documentation: 'Coolant Off', insertText: 'M09' },
  { label: 'M13', documentation: 'Live Tool On (Clockwise)', insertText: 'M13 S${1:2500}' },
  { label: 'M15', documentation: 'Live Tool Off', insertText: 'M15' },
  { label: 'M30', documentation: 'End of Program, Reset', insertText: 'M30' },
  { label: 'M98', documentation: 'Subprogram Call', insertText: 'M98 P${1:1000}' },
  { label: 'M99', documentation: 'Subprogram End', insertText: 'M99' },
];

export const addressCodes: CncCode[] = [
  { label: 'X', documentation: 'X-Axis Absolute Coordinate (Diameter)', insertText: 'X${1:0.0}' },
  { label: 'U', documentation: 'X-Axis Incremental Coordinate', insertText: 'U${1:0.0}' },
  { label: 'Z', documentation: 'Z-Axis Absolute Coordinate', insertText: 'Z${1:0.0}' },
  { label: 'W', documentation: 'Z-Axis Incremental Coordinate', insertText: 'W${1:0.0}' },
  { label: 'C', documentation: 'C-Axis (Rotational) Coordinate', insertText: 'C${1:0.0}' },
  { label: 'F', documentation: 'Feed Rate', insertText: 'F${1:0.005}' },
  { label: 'S', documentation: 'Spindle Speed', insertText: 'S${1:3000}' },
  { label: 'T', documentation: 'Tool Number and Offset', insertText: 'T${1:0101}' },
  { label: 'N', documentation: 'Block/Sequence Number', insertText: 'N${1:100}' },
  { label: 'P', documentation: 'Parameter/Subprogram Number/Dwell Time', insertText: 'P${1:1000}' },
  { label: 'Q', documentation: 'Parameter/Depth of Cut', insertText: 'Q${1:0.01}' },
  { label: 'R', documentation: 'Parameter/Retract Plane', insertText: 'R${1:0.1}' },
];
