# Video walkthrough · 6 minutes 30 seconds

Record your webcam and screen together. Keep the README, live dashboard, and browser DevTools open.

| Time | On screen | What to say and show |
| --- | --- | --- |
| 0:00–1:30 | README diagram and pricing audit | “This is a media web app with 50,000 daily active users and 15 million API requests each month. Traffic enters through the load balancer. Four app servers run across two zones, and PostgreSQL has a standby. The first estimate used an older EC2 rate. AWS lists 16.70 cents per hour for this instance. I also added eight dollars for cross-zone traffic. NAT processing and internet transfer appear on different lines because AWS bills them separately.” Show the EC2 and transfer sources. |
| 1:30–3:30 | Live dashboard | Start with the default $1,417.14. Check the four boxes one at a time. “Right-sizing lowers the server bill. The Savings Plan estimate applies to the new server cost. The endpoint keeps S3 traffic off the NAT gateways. The storage policy moves rarely accessed files into Standard-IA and still includes retrieval charges.” Point out the final $985.68, $431.46 saved, 30.4%, and the $0.94 to $0.66 change per 10,000 requests. |
| 3:30–5:15 | Dashboard and DevTools | Confirm $985.68 + $431.46 = $1,417.14. Set the three inputs to zero and show the unit-cost dashes. Type a negative transfer value, tab out, and show the clamp to zero. Enter 10,000,000 daily users and show that the page still works. Reset, switch to a 390 px mobile viewport, and scroll through the controls, chart and bill. Reload with DevTools open and show the Console and Network tabs. |
| 5:15–6:30 | Unit economics and strategy table | “I kept the database standby and app servers in both zones. I would load-test smaller servers and measure peak latency and CPU credits before shipping the change. I would verify the hourly commitment only after seeing steady demand. The goal is to lower what we spend per request while keeping the same availability and latency targets.” |

## QA evidence

Open the [browser QA checklist](https://adeno2003.github.io/week09-finops-cost-optimizer/qa.html) for the automated checks. During the recording, repeat the interactions manually and show the dashboard’s Console and Network tabs.

## LMS submission template

- **Live Demo URL** — https://adeno2003.github.io/week09-finops-cost-optimizer/
- **GitHub Repository** — https://github.com/Adeno2003/week09-finops-cost-optimizer
- **Video Demonstration** — Paste your uploaded public or unlisted video link.

**Timestamps**

- 0:00 — Baseline Architecture & AI Pricing Audit
- 1:30 — Live FinOps Calculator Demo & Optimization Levers
- 3:30 — QA Testing, Responsive Views, Boundary Checks & DevTools Health
- 5:15 — Unit Economics & SLA Synthesis
