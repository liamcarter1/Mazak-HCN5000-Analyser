// Mazak HCN5000 FMS Program Analyzer - Constants and Templates
export const citizenTemplates = {
    sampleProgram: `O0001 (MAZAK HCN5000 - FACE MILL AND POCKET)
(MATERIAL: ALUMINUM 6061)
(STOCK: 4.0 X 4.0 X 1.0 INCH BLOCK)
(TOOL 1 - FACE MILL 3.0 DIA)
N10 G90 G54 G00 X0 Y0
N20 G43 H01 Z1.0
N30 M03 S2000
N40 M08
(FACE MILLING)
N50 G01 Z-0.05 F20.0
N60 X4.5 F40.0
N70 Y0.5
N80 X-0.5
N90 Y1.0
N100 X4.5
N110 Y1.5
N120 X-0.5
N130 Y2.0
N140 X4.5
(RETRACT)
N150 G00 Z1.0
N160 M09
N170 M05
(TOOL 2 - 0.5 DIA END MILL)
N180 T02 M06
N190 G90 G54 G00 X2.0 Y2.0
N200 G43 H02 Z1.0
N210 M03 S3500
N220 M08
(POCKET MILLING - RECTANGULAR)
N230 G01 Z-0.5 F15.0
N240 G41 D02 X2.2 Y2.0 F30.0
N250 Y2.8
N260 X2.8
N270 Y2.2
N280 X2.2
N290 Y2.0
N300 G40
(RETRACT AND END)
N310 G00 Z1.0
N320 M09
N330 M05
N340 G91 G28 Z0
N350 G28 X0 Y0
N360 M30
`,
    mazatrolSample: `(MAZATROL CONVERSATIONAL FORMAT EXAMPLE)
(THIS IS A SIMPLIFIED REPRESENTATION)
UNIT: MM
WORK: G54
MATERIAL: STEEL
TOOL 1: FACE MILL D50
  SPINDLE: 1200 RPM
  FEED: 300 MM/MIN
  
OPERATION 1: FACE
  START: X0 Y0 Z5
  DEPTH: -2.0
  FINISH: 0.2
  
TOOL 2: END MILL D12
  SPINDLE: 2500 RPM
  FEED: 500 MM/MIN
  
OPERATION 2: POCKET
  CENTER: X50 Y50
  LENGTH: 80
  WIDTH: 60
  DEPTH: -15
  FINISH: 0.5
  
END PROGRAM
`,
    fiveAxisSample: `O0002 (5-AXIS TILTED PLANE MILLING)
(MAZAK HCN5000 - 5-AXIS EXAMPLE)
(SETUP - WORK COORDINATE)
N10 G90 G54 G00 X0 Y0
N20 G43 H01 Z50.0
N30 M03 S3000
(TILT TABLE TO 45 DEGREES)
N40 G00 A45.0 C0
N50 G01 Z10.0 F500
(COORDINATE ROTATION FOR TILTED PLANE)
N60 G68.2 X0 Y0 Z0 I0 J1.0 K0 R45.0
(MILLING ON TILTED SURFACE)
N70 G01 X10.0 Y10.0 F300
N80 X30.0
N90 Y30.0
N100 X10.0
N110 Y10.0
(CANCEL ROTATION)
N120 G69
(RETURN TO HOME)
N130 G00 Z50.0
N140 A0 C0
N150 M05
N160 G91 G28 Z0
N170 G28 X0 Y0
N180 M30
`,
    drillingPattern: `O0003 (BOLT CIRCLE DRILLING)
(6 HOLES ON 3.0 DIA BOLT CIRCLE)
N10 G90 G54 G00 X0 Y0
N20 G43 H01 Z1.0
N30 M03 S1500
N40 M08
(DRILL CYCLE)
N50 G81 X1.5 Y2.598 Z-0.75 R0.1 F5.0
N60 X3.0 Y0
N70 X1.5 Y-2.598
N80 X-1.5 Y-2.598
N90 X-3.0 Y0
N100 X-1.5 Y2.598
(CANCEL CYCLE)
N110 G80
N120 G00 Z1.0
N130 M09
N140 M05
N150 G91 G28 Z0
N160 G28 X0 Y0
N170 M30
`
};
export const cncCodeSnippets = {
    // Work Coordinate Systems
    workCoordinates: [
        { label: 'G54', documentation: 'Work Coordinate System 1', insertText: 'G54' },
        { label: 'G55', documentation: 'Work Coordinate System 2', insertText: 'G55' },
        { label: 'G56', documentation: 'Work Coordinate System 3', insertText: 'G56' },
        { label: 'G57', documentation: 'Work Coordinate System 4', insertText: 'G57' },
        { label: 'G58', documentation: 'Work Coordinate System 5', insertText: 'G58' },
        { label: 'G59', documentation: 'Work Coordinate System 6', insertText: 'G59' },
    ],
    // Plane Selection
    planeSelection: [
        { label: 'G17', documentation: 'XY Plane Selection', insertText: 'G17' },
        { label: 'G18', documentation: 'ZX Plane Selection', insertText: 'G18' },
        { label: 'G19', documentation: 'YZ Plane Selection', insertText: 'G19' },
    ],
    // Tool Length Compensation
    toolCompensation: [
        { label: 'G43', documentation: 'Tool Length Compensation + (H code)', insertText: 'G43 H' },
        { label: 'G44', documentation: 'Tool Length Compensation - (H code)', insertText: 'G44 H' },
        { label: 'G49', documentation: 'Cancel Tool Length Compensation', insertText: 'G49' },
    ],
    // Cutter Compensation
    cutterComp: [
        { label: 'G40', documentation: 'Cancel Cutter Compensation', insertText: 'G40' },
        { label: 'G41', documentation: 'Cutter Compensation Left (D code)', insertText: 'G41 D' },
        { label: 'G42', documentation: 'Cutter Compensation Right (D code)', insertText: 'G42 D' },
    ],
    // Drilling Cycles
    drillingCycles: [
        { label: 'G73', documentation: 'High-Speed Peck Drilling Cycle', insertText: 'G73 X Y Z R Q F' },
        { label: 'G81', documentation: 'Drilling Cycle', insertText: 'G81 X Y Z R F' },
        { label: 'G82', documentation: 'Drilling Cycle with Dwell', insertText: 'G82 X Y Z R P F' },
        { label: 'G83', documentation: 'Peck Drilling Cycle', insertText: 'G83 X Y Z R Q F' },
        { label: 'G84', documentation: 'Tapping Cycle', insertText: 'G84 X Y Z R F' },
        { label: 'G85', documentation: 'Boring Cycle', insertText: 'G85 X Y Z R F' },
        { label: 'G86', documentation: 'Boring Cycle with Spindle Stop', insertText: 'G86 X Y Z R F' },
        { label: 'G89', documentation: 'Boring Cycle with Dwell', insertText: 'G89 X Y Z R P F' },
        { label: 'G80', documentation: 'Cancel Canned Cycle', insertText: 'G80' },
    ],
    // 5-Axis Codes
    fiveAxisCodes: [
        { label: 'G68.2', documentation: '3D Coordinate System Rotation', insertText: 'G68.2 X Y Z I J K R' },
        { label: 'G69', documentation: 'Cancel Coordinate Rotation', insertText: 'G69' },
    ],
    // Mazatrol Keywords (for syntax highlighting)
    mazatrolKeywords: [
        'UNIT', 'MM', 'INCH', 'WORK', 'MATERIAL', 'TOOL', 'SPINDLE', 'FEED',
        'OPERATION', 'FACE', 'POCKET', 'DRILL', 'TAP', 'BORE', 'CONTOUR',
        'START', 'END', 'CENTER', 'LENGTH', 'WIDTH', 'DEPTH', 'FINISH',
        'ROUGH', 'SEMI', 'RPM', 'IPM', 'MMPM'
    ],
    // Common M-Codes
    mCodes: [
        { label: 'M00', documentation: 'Program Stop', insertText: 'M00' },
        { label: 'M01', documentation: 'Optional Stop', insertText: 'M01' },
        { label: 'M02', documentation: 'Program End', insertText: 'M02' },
        { label: 'M03', documentation: 'Spindle On Clockwise', insertText: 'M03 S' },
        { label: 'M04', documentation: 'Spindle On Counterclockwise', insertText: 'M04 S' },
        { label: 'M05', documentation: 'Spindle Stop', insertText: 'M05' },
        { label: 'M06', documentation: 'Tool Change', insertText: 'M06' },
        { label: 'M08', documentation: 'Coolant On', insertText: 'M08' },
        { label: 'M09', documentation: 'Coolant Off', insertText: 'M09' },
        { label: 'M30', documentation: 'Program End and Reset', insertText: 'M30' },
        { label: 'M60', documentation: 'Pallet Change', insertText: 'M60' },
    ],
};
// Machine-specific constants
export const MACHINE_CONSTANTS = {
    MACHINE_NAME: 'Mazak HCN5000',
    MACHINE_TYPE: 'Horizontal Machining Center',
    AXES: ['X', 'Y', 'Z', 'A', 'C'],
    MAX_SPINDLE_SPEED: 12000, // RPM
    MAX_FEED_RATE: 30000, // mm/min
    TOOL_CHANGE_TIME: 4.0, // seconds
    PALLET_CHANGE_TIME: 20.0, // seconds
    RAPID_RATE: 50000, // mm/min (typical)
};
