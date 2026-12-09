# Week 09 · AWS FinOps Cost Optimizer

A browser-based monthly cost model for a media web application in AWS US East (N. Virginia). The default scenario costs **$1,417.14/month**. Enabling all four levers reduces that to **$985.68/month**, saving **$431.46 (30.4%)**. At 15 million API requests, modeled cost per 10,000 requests falls from **$0.94 to $0.66**.

[Live calculator](https://adeno2003.github.io/week09-finops-cost-optimizer/) · [Browser QA](https://adeno2003.github.io/week09-finops-cost-optimizer/qa.html)

## Architecture and baseline workload

50,000 daily active users generate 15 million API requests and 2,000 GB of public outbound data per month. Four Linux EC2 instances serve the application behind a public ALB, with two instances per Availability Zone. Assume 14% average CPU utilization across the original t3.xlarge fleet, pending load testing. The database is Amazon RDS for PostgreSQL with a Multi-AZ standby. The app stores media in S3 and has no dedicated cache in this scenario.

```mermaid
flowchart TD
    U["Users"] --> ALB["Public Application Load Balancer"]
    ALB --> A["AZ A · 2 private app servers"]
    ALB --> B["AZ B · 2 private app servers"]
    A --> DB["RDS PostgreSQL · Multi-AZ"]
    B --> DB
    A --> NA["NAT Gateway · AZ A"]
    B --> NB["NAT Gateway · AZ B"]
    NA --> D["S3 and external services"]
    NB --> D
```

| Baseline item | Usage and modeled rate | Monthly USD |
| --- | --- | ---: |
| EC2 compute | 4 × 730 hours × $0.1670 | $487.64 |
| EC2 boot EBS | 4 × 30 GiB × $0.08 | $9.60 |
| RDS db.m5.large | Multi-AZ × 730 hours × $0.356 | $259.88 |
| RDS gp3 | 500 GiB × $0.23 per GiB-month | $115.00 |
| ALB | 730 hours × $0.0225 + 2,000 LCU-hours × $0.008 | $32.42 |
| Public IPv4 | 2 ALB and 2 NAT addresses × 730 hours × $0.005 | $14.60 |
| NAT base hours | 2 × 730 hours × $0.045 | $65.70 |
| NAT data processing | 3,000 GB × $0.045 | $135.00 |
| Internet egress | (2,000 − 100) GB × $0.09 | $171.00 |
| Cross-AZ app transfer | 400 GB × $0.01 per billed side × 2 sides | $8.00 |
| S3 Standard | 5,000 GB × $0.023 | $115.00 |
| S3 PUT and GET | 500,000 PUTs × $0.005/1,000 + 2,000,000 GETs × $0.0004/1,000 | $3.30 |
| **Total** | | **$1,417.14** |

## Optimization strategy

Savings in the first four rows compare each switch independently against the baseline.

| Change | Trade-off / SLA protection | Savings per month | Baseline saved |
| --- | --- | ---: | ---: |
| Right-size to four t3.large servers | Retain two instances per AZ. Test peak latency, memory, and CPU credits. A smaller instance halves vCPU and memory, and the projected 28% average CPU leaves little room below its 30% credit baseline. Roll back if p95 latency or resource saturation degrades. | $243.82 | 17.2% |
| Model a one-year Compute Savings Plan | Assume 25% effective EC2 savings at full commitment utilization. Confirm steady hourly spend after right-sizing and obtain a real plan quote before committing. | $121.91 | 8.6% |
| S3 gateway endpoint | Route 75% of NAT bytes through the endpoint. Associate both route tables, test endpoint and bucket policies, and retain both NAT gateways for other traffic. | $101.25 | 7.1% |
| S3 lifecycle to Standard-IA | Tier 60% of stored bytes only after verifying access patterns, object size and retention. Budget for retrieval and transitions. | $25.44 | 1.8% |
| **All four changes** | **Both app AZs and Multi-AZ PostgreSQL remain in service.** | **$431.46** | **30.4%** |

## Pricing audit

The initial ChatGPT worksheet used $0.1664 and $0.0832 for t3.xlarge and t3.large. The official T3 pricing table lists **$0.1670** and **$0.0835** for Linux in N. Virginia. The initial draft also omitted billed cross-AZ application transfer. Adding 400 GB at $0.01 on each billed side adds $8.00. NAT processing already appeared in the draft as a separate 3,000 GB charge. The final bill of materials also includes two NAT hourly charges, public IPv4, and an ALB. The PostgreSQL primary and standby stay in place for every scenario. [EC2 T3 rates](https://aws.amazon.com/ec2/instance-types/t3/) · [EC2 transfer](https://aws.amazon.com/ec2/pricing/on-demand/) · [VPC pricing](https://aws.amazon.com/vpc/pricing/) · [S3 gateway endpoints](https://docs.aws.amazon.com/vpc/latest/privatelink/vpc-endpoints-s3.html)

| Rate or billing dimension | Source and audit status |
| --- | --- |
| EC2 Linux T3 and data transfer | AWS T3 price table and EC2 On-Demand pricing. The model assumes the account's shared 100 GB allowance is available and stays within the first paid internet tier. |
| EBS gp3 and ALB | [AWS EBS gp3 pricing guidance](https://docs.aws.amazon.com/prescriptive-guidance/latest/optimize-costs-microsoft-workloads/ebs-migrate-gp2-gp3.html) · [Elastic Load Balancing pricing](https://aws.amazon.com/elasticloadbalancing/pricing/). For the ALB the model uses the larger of processed bytes and the assumed connection/rule floor, with uniform load across hours. |
| RDS PostgreSQL | [AWS RDS PostgreSQL pricing](https://aws.amazon.com/rds/postgresql/pricing/) explains deployment and storage billing. AWS’s [N. Virginia RDS offer file](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonRDS/current/us-east-1/index.json) confirms $0.356 per hour (AFN964YW7U6U2DTQ) and $0.23 per GB-month (J7S7KD4WFDNQWKNX). gp3 includes baseline performance, with no additional IOPS or throughput purchased in this model. |
| NAT and public IPv4 | [AWS VPC pricing](https://aws.amazon.com/vpc/pricing/) separates hourly NAT, NAT per-GB processing, and public IPv4. Its Ohio worked example uses the same modeled $0.045 hourly and per-GB NAT rates. |
| S3 storage and operations | [Amazon S3 pricing](https://aws.amazon.com/s3/pricing/) lists separate Standard/Standard-IA storage, requests, retrieval and lifecycle dimensions. This scenario models 500,000 lifecycle transitions in the modeled month ($0.01 per 1,000), 5% of GETs in IA and retrieval bytes equal to 5% of internet transfer. Standard-IA assumes qualifying objects remain for at least 30 days and meet the minimum size. |
| Commitment | [AWS Savings Plans](https://aws.amazon.com/savingsplans/compute-pricing/) prices a commitment in dollars per hour. The 25% factor is a transparent scenario assumption at full coverage, with no AWS commitment purchased. |

Recreate the baseline in [AWS Pricing Calculator](https://calculator.aws/) with US East (N. Virginia), Linux shared On-Demand EC2, PostgreSQL Multi-AZ DB instance deployment, and the line-item volumes above. This repository records AWS documentation and official regional offer-file cross-checks. It does not contain a saved AWS Calculator quote. Taxes, credits beyond the shared transfer allowance, monitoring, DNS, backup overage, excess burst credits and other account-specific charges are outside scope.

### How the math works

Each usage-based line is quantity × unit rate. NAT volume scales as 1.5 × public egress volume, with the endpoint bypassing 75% of that volume. Public egress and cross-AZ app traffic stay separate. S3 request counts scale with API volume using the baseline ratio. The Savings Plan multiplier applies after right-sizing, so the combined EC2 savings compound. The app rounds line items to cents before summing and subtracts optimized total from baseline to calculate savings. Unit cost is monthly cost divided by volume and multiplied by the displayed unit size. A zero denominator displays a dash. Inputs are bounded from zero to the supported maximum.

## Run locally

Requires Python 3 and a current browser. The static app has no dependencies to install.

```sh
python -m http.server 8000
```

Open http://localhost:8000 from the repository root. The optimizer updates as you change inputs and checkboxes.

## AI disclosure and prompt appendix

ChatGPT generated the initial architecture estimate, scaffolded the HTML/CSS/JavaScript dashboard, and assisted with the audit and QA. The exact textual prompt submitted in the chat was:

> [@GitHub](plugin://github@openai-curated-remote?remotePluginId=plugin_connector_1p_1a69035c238881919c4190932b2df699) [https://github.com/Adeno2003/week09-finops-cost-optimizer](https://github.com/Adeno2003/week09-finops-cost-optimizer) do this assignment

The assignment Markdown was attached to that prompt and supplied the workload example, optimization requirements, pricing checklist, QA rubric, and recording requirements. The initial draft correctly separated recurring compute, RDS, NAT, public egress, and S3 costs. The audit updated EC2 rates, added cross-AZ transfer, and documented the difference between an effective-discount scenario and a plan quote.

## QA test summary

The [browser QA page](https://adeno2003.github.io/week09-finops-cost-optimizer/qa.html) exercises the bill-of-materials sum, each switch, their combined savings, the reset, edge cases, desktop and mobile layout, and asset status checks. All seven browser checks passed on the deployed site, including 1920 × 1080, 390 × 844, and 320 × 844 viewports. Dashboard assets returned HTTP 200, and browser inspection showed no app-origin console errors or warnings. The browser extension emitted its own diagnostic messages. Repeat the Console and Network inspection in the recording.

See [the QA and recording guide](DEMO.md) for verification results and the timed walkthrough.
