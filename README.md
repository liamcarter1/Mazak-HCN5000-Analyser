Mazak HCN5000 FMS Program Analyzer
An intelligent program analyzer for Mazak HCN5000 horizontal machining centers with support for:

Mazatrol conversational programming
EIA/ISO G-code (standard milling)
5-axis visualization (X/Y/Z/A/C)
AI-powered analysis and optimization
Features
📝 Dual Language Support: Mazatrol and G-code
🎯 3D Toolpath Visualization: Multi-view milling paths
🤖 AI Analysis: Powered by Google Gemini
⚡ Cycle Time Estimation: Accurate time predictions
🔍 Collision Detection: 5-axis interference checking
💡 Optimization Suggestions: AI-driven improvements
Getting Started
Install dependencies:

npm install
Configure your API key in 

.env
:

GEMINI_API_KEY=your_api_key_here
Run the development server:

npm run dev
Open http://localhost:3000

Machine Specifications
Type: Horizontal Machining Center (HMC)
Axes: 5-axis (X/Y/Z linear + A/C rotary)
Control: Mazatrol Matrix/Smooth
Programming: Mazatrol conversational + EIA/ISO G-code
Features: Automatic Tool Changer (ATC), Pallet Changer (FMS)
Usage
Load your Mazak program (Mazatrol or G-code)
Click "Analyze" to process the program
View toolpaths in 3D simulation
Review cycle time and optimization suggestions
Technology Stack
React + TypeScript
Three.js for 3D visualization
Google Gemini AI for analysis
Monaco Editor for code editing
