# Traceability Matrix

This file maps every requirement heading extracted from the three converted Word files
(`docs/00-requirements/ERP_COMPANY.md`, `CUSTOMER_APP.md`, `ENGINEER_APP.md`) to their
corresponding phases (P00–P15), per `BOOTSTRAP_PROMPT.md` §3.2 phase scope map and each
`PHASE-NN` file's "Requirement references" section.

Extraction counts (verified by `tools/check-traceability.mjs`):

- ERP_COMPANY.md: 16 headings
- CUSTOMER_APP.md: 30 headings
- ENGINEER_APP.md: 37 headings
- TOTAL: 83 headings

A heading may list multiple phases when §3.2 or a phase file distributes it across phases.
`P11` (Engineer App — all 22 sections) and `P12` (Customer App — all sections) are the
app-UI implementation phases and appear alongside the backend/business phase that owns each
section's logic.

## ERP Company Requirements

| Requirement Heading                                                           | Phase              |
| ----------------------------------------------------------------------------- | ------------------ |
| 1. إدارة الموارد البشرية والموظفين (HR & Workforce)                           | Phase 01, Phase 03 |
| 2. إدارة العملاء والمبيعات (CRM & Sales)                                      | Phase 04           |
| 3. إدارة عروض الأسعار والعقود (Quotations & Contracts)                        | Phase 05           |
| 4. إدارة المشروعات والعقارات والوحدات السكنية (Projects / Properties / Units) | Phase 06           |
| 5. إدارة المشتريات والموردين (Purchasing & Suppliers)                         | Phase 08           |
| 6. الإدارة المالية والمحاسبة (Finance & Accounting)                           | Phase 09           |
| 7. الإدارة الهندسية والجودة (Engineering & Quality)                           | Phase 02, Phase 07 |
| 8. خدمة العملاء والضمان والصيانة (Customer Service & Warranty)                | Phase 10           |
| 9. لوحة القيادة العامة                                                        | Phase 13           |
| 2. المراقبة المالية                                                           | Phase 13           |
| 3. مراقبة المشروعات والتنفيذ                                                  | Phase 13           |
| 4. مراقبة الموظفين والإدارات                                                  | Phase 13           |
| 5. مراقبة المبيعات والعملاء                                                   | Phase 13           |
| 6. مركز الموافقات والقرارات                                                   | Phase 13           |
| 7. مركز التنبيهات والمخاطر                                                    | Phase 13           |
| 8. التقارير التنفيذية                                                         | Phase 13           |

## Customer App Requirements

| Requirement Heading                                         | Phase                        |
| ----------------------------------------------------------- | ---------------------------- |
| أولًا: إنشاء حساب جديد – Sign Up                             | Phase 01, Phase 12           |
| ثانيًا: تسجيل الدخول – Login                                 | Phase 01, Phase 12           |
| ثالثًا: استكشاف الشركة – Explore Company                     | Phase 12                     |
| رابعًا: طلب التعاقد مع الشركة – Contract Request             | Phase 04, Phase 12           |
| خامسًا: التعامل مع المستخدم غير المتعاقد                     | Phase 05, Phase 12           |
| سادسًا: تحويل المستخدم إلى عميل متعاقد – Customer Activation | Phase 05, Phase 12           |
| سابعًا: حالات الحساب – Account States                        | Phase 01, Phase 12           |
| 1. الرئيسية – Home Dashboard                                | Phase 12, Phase 13           |
| 2. وحدتي والعرض ثلاثي الأبعاد – My Property & 3D View       | Phase 06, Phase 12           |
| 3. مراحل التشطيب – Project Progress                         | Phase 07, Phase 12           |
| 1. أعمال التأسيس.                                           | Phase 01, Phase 12           |
| 2. أعمال الكهرباء.                                          | Phase 01, Phase 12           |
| 3. أعمال السباكة.                                           | Phase 01, Phase 12           |
| 4. أعمال المحارة.                                           | Phase 01, Phase 12           |
| 5. أعمال العزل.                                             | Phase 01, Phase 12           |
| 6. أعمال الأرضيات.                                          | Phase 01, Phase 12           |
| 7. أعمال الدهانات.                                          | Phase 01, Phase 12           |
| 8. أعمال النجارة.                                           | Phase 01, Phase 12           |
| 9. التركيبات النهائية.                                      | Phase 01, Phase 12           |
| 10. المراجعة والاستلام.                                     | Phase 01, Phase 12           |
| 4. التكاليف والمدفوعات – Costs & Payments                   | Phase 04, Phase 09, Phase 12 |
| 5. المستندات – Documents                                    | Phase 12                     |
| 6. خدمة العملاء – Customer Service                          | Phase 05, Phase 10, Phase 12 |
| 7. الاستلام – Handover                                      | Phase 01, Phase 10, Phase 12 |
| 8. الضمان والصيانة – Warranty & Maintenance                 | Phase 10, Phase 12           |
| 9. الإشعارات – Notifications Center                         | Phase 02, Phase 12           |
| 10. المواعيد والزيارات – Appointments & Visits              | Phase 02, Phase 10, Phase 12 |
| 11. حساب العميل – My Account                                | Phase 12                     |
| 12. التواصل والأسئلة الشائعة – Contact Us & FAQ             | Phase 02, Phase 12           |
| 13. سجل النشاط – Activity History                           | Phase 12                     |

## Engineer App Requirements

| Requirement Heading                                                     | Phase                        |
| ----------------------------------------------------------------------- | ---------------------------- |
| 1. Login & Account Security — تسجيل الدخول وأمان الحساب                 | Phase 01, Phase 11           |
| 2. Engineer Dashboard — لوحة تحكم المهندس                               | Phase 11, Phase 13           |
| 3. My Work Today — أعمالي اليوم                                         | Phase 11                     |
| 4. My Assigned Projects — مشاريعي المسندة                               | Phase 06, Phase 11           |
| 5. Assigned Units — الوحدات المسندة إليّ                                 | Phase 06, Phase 11           |
| 6. Unit Details — تفاصيل الوحدة                                         | Phase 06, Phase 11           |
| 7. Rooms Management — إدارة الغرف                                       | Phase 06, Phase 11           |
| 8. Finishing Stages — مراحل التشطيب                                     | Phase 07, Phase 11           |
| 1. أعمال التكسير والتجهيز.                                              | Phase 07, Phase 11           |
| 2. أعمال المباني والمحارة.                                              | Phase 07, Phase 11           |
| 3. أعمال العزل.                                                         | Phase 07, Phase 11           |
| 4. أعمال الكهرباء.                                                      | Phase 07, Phase 11           |
| 5. أعمال السباكة.                                                       | Phase 07, Phase 11           |
| 6. أعمال التكييف والتأسيسات.                                            | Phase 07, Phase 11           |
| 7. أعمال الأرضيات والسيراميك.                                           | Phase 07, Phase 11           |
| 8. أعمال الجبس والأسقف.                                                 | Phase 07, Phase 11           |
| 9. أعمال الدهانات.                                                      | Phase 07, Phase 11           |
| 10. أعمال النجارة والأبواب.                                             | Phase 07, Phase 11           |
| 11. أعمال الألوميتال والزجاج.                                           | Phase 07, Phase 11           |
| 12. تركيب الأدوات الصحية.                                               | Phase 07, Phase 11           |
| 13. تركيب وحدات الإضاءة.                                                | Phase 07, Phase 11           |
| 14. التشطيبات النهائية.                                                 | Phase 07, Phase 11           |
| 15. التنظيف والتجهيز للاستلام.                                          | Phase 07, Phase 11           |
| 9. Task Management — إدارة المهام                                       | Phase 06, Phase 11           |
| 10. Checklists & Technical Requirements — قوائم الفحص والمتطلبات الفنية | Phase 07, Phase 11           |
| 11. Photo & Media Capture — التصوير والتوثيق                            | Phase 07, Phase 11           |
| 12. Site Reports — تقارير الموقع                                        | Phase 07, Phase 11           |
| 13. Measurements & Quality Inspection — القياسات وفحص الجودة            | Phase 07, Phase 11           |
| 14. Stage Submission — إرسال المرحلة للاعتماد                           | Phase 07, Phase 11           |
| 15. Issues & Rework — المشكلات وإعادة العمل                             | Phase 07, Phase 11           |
| 16. Purchase Requests — طلبات الشراء                                    | Phase 08, Phase 11           |
| 17. Drawings & Technical Documents — الرسومات والمستندات الهندسية       | Phase 07, Phase 11           |
| 18. Notifications & Alerts — الإشعارات والتنبيهات                       | Phase 02, Phase 11           |
| 19. Connectivity & Sync Status — حالة الاتصال والعمليات                 | Phase 02, Phase 11           |
| 20. Work History — سجل أعمال المهندس                                    | Phase 07, Phase 11           |
| 21. Profile & Settings — الملف الشخصي والإعدادات                        | Phase 01, Phase 03, Phase 11 |
| 22. Help & Support — المساعدة والدعم                                    | Phase 11                     |

## Summary

- **Phase 00**: foundation / tooling (no requirement headings)
- **Phase 01**: identity & access — ERP §1; CUS Login, Account States; ENG Login & Account Security
- **Phase 02**: platform services — CUS Notifications Center; ENG Notifications & Alerts, Connectivity & Sync Status, Photo & Media Capture
- **Phase 03**: HR/organization — ENG Profile & Settings
- **Phase 04**: CRM/sales part 1 — ERP CRM & Sales
- **Phase 05**: quotations/contracts — ERP Quotations & Contracts; CUS Contract Request, non-contracted user rules, Customer Activation; ENG Assigned Units, Unit Details, Finishing Stages (contract-linked)
- **Phase 06**: projects part 1 — ERP Projects/Properties/Units; CUS Project Progress; ENG My Assigned Projects, Assigned Units, Unit Details, Rooms Management, Task Management
- **Phase 07**: engineering/quality — ERP Engineering & Quality; CUS Project Progress + finishing-stage examples 1–10; ENG Finishing Stages + finishing-stage examples 1–15, Checklists, Photo & Media Capture, Site Reports, Measurements, Stage Submission, Issues & Rework, Purchase Requests, Drawings, Work History
- **Phase 08**: procurement — ERP Purchasing & Suppliers; ENG Purchase Requests, Drawings & Technical Documents
- **Phase 09**: finance — ERP Finance & Accounting; CUS Costs & Payments (customer-visible projection)
- **Phase 10**: support/warranty — ERP Customer Service & Warranty; CUS Customer Service, Handover, Warranty & Maintenance, Appointments & Visits, Contact Us & FAQ; ENG Notifications & Alerts, Work History
- **Phase 11**: Engineer App UI — all 22 ENG sections
- **Phase 12**: Customer App UI — all CUS sections
- **Phase 13**: reporting/dashboard — ERP Dashboard (لوحة القيادة العامة) + blocks 2–8; CUS Home Dashboard; ENG Engineer Dashboard
- **Phase 14**: hardening — cross-cutting (no dedicated requirement headings)
- **Phase 15**: release operations — cross-cutting (no dedicated requirement headings)
