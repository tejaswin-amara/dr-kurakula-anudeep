---
title: "Intelligent Protection and Safeguarding of Battery–Supercapacitor Hybrid Energy Storage Systems for Electric Vehicles"
subtitle: "Doctoral Dissertation — BITS Pilani, Hyderabad Campus"
period: "Sep 2021 – Nov 2026"
institution: "Department of Electrical & Electronics Engineering, BITS Pilani, Hyderabad Campus"
tags: ["HESS", "Fuzzy-RL", "CC-CV SOC", "G2V / V2G", "ROCASIN", "Digital Twin", "dSPACE HIL"]
featured: true
---

This doctoral work establishes a dual-layered protection framework for passive battery–supercapacitor Hybrid Energy Storage Systems (HESS) in electric vehicles, combining internal electrical coordination with external physical safeguarding and Digital Twin health monitoring.

### Supervision & Support
- **Supervisor:** Prof. Alivelu Manga Parimi (Department of EEE, BITS Pilani, Hyderabad Campus)
- **Co-Supervisors:** Prof. Sandip S. Deshmukh (Department of Mechanical Engineering) and Prof. Parikshit Sahatiya (Department of EEE)
- **Research Support:** Initial financial and technical support from the Defence Research and Development Organisation (DRDO) through the Centre for Advanced Systems (CAS), Hyderabad.

### Core Contributions
1. **Modified Passive Topology & Static Power Coordination:** Added supervisory current-limiting control (6 A thresholds) validated on a dSPACE RTI 1202 MicroLabBox, preventing overcharging and over-discharging without adding power electronic converters.
2. **Hybrid Fuzzy Reinforcement Learning Controller:** Coupled rule-based Fuzzy Logic with tabular Q-learning (10 states, 21 actions, alpha = 0.1, gamma = 0.95). Simulation efficiency rose from 77.69% (passive) and 88.59% (standalone fuzzy) to 100%, with 97.34% average real-time HIL efficiency and a drop in transient battery current share from 41.23% to 31.09%.
3. **Sequential CC-CV State-of-Charge Regulation:** Eliminated battery-to-supercapacitor back-charging and 50% supercapacitor undercharging, cutting battery charging time by 35% (200 s to 70 s) and supercapacitor charging time by 98.5% (10 s to 0.15 s).
4. **Unified Bidirectional G2V, V2G, Traction & PV Control:** Validated a surrogate RL controller on an ESP32 + ThingSpeak HIL testbed, improving efficiency across G2V (68% to 84%), V2G (62% to 94%), EV traction (80% to 95%), and PV-integrated modes (66% to 97%).
5. **Physical Safeguarding & Component Digital Twin:** Characterized ROCASIN (NBR-based Rocket Case Insulation Rubber) via Dynamic Mechanical Analysis from -140 °C to 100 °C and benchmarked eight regressors. Random Forest achieved MAE 0.0258, MSE 0.0049, and R² 0.9999, with physical-to-virtual synchronization errors of 0.0013–0.0088 powering Safe, Caution, and Danger predictive maintenance alerts.
