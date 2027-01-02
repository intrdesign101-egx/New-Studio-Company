# Traceability Matrix

This file maps every requirement heading extracted from the three converted Word files
(`docs/00-requirements/ERP_COMPANY.md`, `CUSTOMER_APP.md`, `ENGINEER_APP.md`) to their
corresponding phases (P00–P15), per `BOOTSTRAP_PROMPT.md` §3.2 phase scope map and each
`PHASE-NN` file's "Requirement references" section.

Extraction counts (verified by `tools/check-traceability.mjs`):

- ERP_COMPANY.md: 16 headings
- CUSTOMER_APP.md: 20 headings
- ENGINEER_APP.md: 22 headings
- TOTAL: 58 headings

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
| 4. التكاليف والمدفوعات – Costs & Payments                   | Phase 09, Phase 12           |
| 5. المستندات – Documents                                    | Phase 12                     |
| 6. خدمة العملاء – Customer Service                          | Phase 10, Phase 12           |
| 7. الاستلام – Handover                                      | Phase 10, Phase 12           |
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

Generated from the tables above.

- **Phase 00**: no requirement headings (cross-cutting)
- **Phase 01**: ERP 1. إدارة الموارد البشرية والموظفين (HR & Workforce); CUS أولًا: إنشاء حساب جديد – Sign Up, ثانيًا: تسجيل الدخول – Login, سابعًا: حالات الحساب – Account States; ENG 1. Login & Account Security — تسجيل الدخول وأمان الحساب, 21. Profile & Settings — الملف الشخصي والإعدادات
- **Phase 02**: ERP 7. الإدارة الهندسية والجودة (Engineering & Quality); CUS 9. الإشعارات – Notifications Center, 10. المواعيد والزيارات – Appointments & Visits, 12. التواصل والأسئلة الشائعة – Contact Us & FAQ; ENG 18. Notifications & Alerts — الإشعارات والتنبيهات, 19. Connectivity & Sync Status — حالة الاتصال والعمليات
- **Phase 03**: ERP 1. إدارة الموارد البشرية والموظفين (HR & Workforce); ENG 21. Profile & Settings — الملف الشخصي والإعدادات
- **Phase 04**: ERP 2. إدارة العملاء والمبيعات (CRM & Sales); CUS رابعًا: طلب التعاقد مع الشركة – Contract Request
- **Phase 05**: ERP 3. إدارة عروض الأسعار والعقود (Quotations & Contracts); CUS خامسًا: التعامل مع المستخدم غير المتعاقد, سادسًا: تحويل المستخدم إلى عميل متعاقد – Customer Activation
- **Phase 06**: ERP 4. إدارة المشروعات والعقارات والوحدات السكنية (Projects / Properties / Units); CUS 2. وحدتي والعرض ثلاثي الأبعاد – My Property & 3D View; ENG 4. My Assigned Projects — مشاريعي المسندة, 5. Assigned Units — الوحدات المسندة إليّ, 6. Unit Details — تفاصيل الوحدة, 7. Rooms Management — إدارة الغرف, 9. Task Management — إدارة المهام
- **Phase 07**: ERP 7. الإدارة الهندسية والجودة (Engineering & Quality); CUS 3. مراحل التشطيب – Project Progress; ENG 8. Finishing Stages — مراحل التشطيب, 10. Checklists & Technical Requirements — قوائم الفحص والمتطلبات الفنية, 11. Photo & Media Capture — التصوير والتوثيق, 12. Site Reports — تقارير الموقع, 13. Measurements & Quality Inspection — القياسات وفحص الجودة, 14. Stage Submission — إرسال المرحلة للاعتماد, 15. Issues & Rework — المشكلات وإعادة العمل, 17. Drawings & Technical Documents — الرسومات والمستندات الهندسية, 20. Work History — سجل أعمال المهندس
- **Phase 08**: ERP 5. إدارة المشتريات والموردين (Purchasing & Suppliers); ENG 16. Purchase Requests — طلبات الشراء
- **Phase 09**: ERP 6. الإدارة المالية والمحاسبة (Finance & Accounting); CUS 4. التكاليف والمدفوعات – Costs & Payments
- **Phase 10**: ERP 8. خدمة العملاء والضمان والصيانة (Customer Service & Warranty); CUS 6. خدمة العملاء – Customer Service, 7. الاستلام – Handover, 8. الضمان والصيانة – Warranty & Maintenance, 10. المواعيد والزيارات – Appointments & Visits
- **Phase 11**: ENG 1. Login & Account Security — تسجيل الدخول وأمان الحساب, 2. Engineer Dashboard — لوحة تحكم المهندس, 3. My Work Today — أعمالي اليوم, 4. My Assigned Projects — مشاريعي المسندة, 5. Assigned Units — الوحدات المسندة إليّ, 6. Unit Details — تفاصيل الوحدة, 7. Rooms Management — إدارة الغرف, 8. Finishing Stages — مراحل التشطيب, 9. Task Management — إدارة المهام, 10. Checklists & Technical Requirements — قوائم الفحص والمتطلبات الفنية, 11. Photo & Media Capture — التصوير والتوثيق, 12. Site Reports — تقارير الموقع, 13. Measurements & Quality Inspection — القياسات وفحص الجودة, 14. Stage Submission — إرسال المرحلة للاعتماد, 15. Issues & Rework — المشكلات وإعادة العمل, 16. Purchase Requests — طلبات الشراء, 17. Drawings & Technical Documents — الرسومات والمستندات الهندسية, 18. Notifications & Alerts — الإشعارات والتنبيهات, 19. Connectivity & Sync Status — حالة الاتصال والعمليات, 20. Work History — سجل أعمال المهندس, 21. Profile & Settings — الملف الشخصي والإعدادات, 22. Help & Support — المساعدة والدعم
- **Phase 12**: CUS أولًا: إنشاء حساب جديد – Sign Up, ثانيًا: تسجيل الدخول – Login, ثالثًا: استكشاف الشركة – Explore Company, رابعًا: طلب التعاقد مع الشركة – Contract Request, خامسًا: التعامل مع المستخدم غير المتعاقد, سادسًا: تحويل المستخدم إلى عميل متعاقد – Customer Activation, سابعًا: حالات الحساب – Account States, 1. الرئيسية – Home Dashboard, 2. وحدتي والعرض ثلاثي الأبعاد – My Property & 3D View, 3. مراحل التشطيب – Project Progress, 4. التكاليف والمدفوعات – Costs & Payments, 5. المستندات – Documents, 6. خدمة العملاء – Customer Service, 7. الاستلام – Handover, 8. الضمان والصيانة – Warranty & Maintenance, 9. الإشعارات – Notifications Center, 10. المواعيد والزيارات – Appointments & Visits, 11. حساب العميل – My Account, 12. التواصل والأسئلة الشائعة – Contact Us & FAQ, 13. سجل النشاط – Activity History
- **Phase 13**: ERP 9. لوحة القيادة العامة, 2. المراقبة المالية, 3. مراقبة المشروعات والتنفيذ, 4. مراقبة الموظفين والإدارات, 5. مراقبة المبيعات والعملاء, 6. مركز الموافقات والقرارات, 7. مركز التنبيهات والمخاطر, 8. التقارير التنفيذية; CUS 1. الرئيسية – Home Dashboard; ENG 2. Engineer Dashboard — لوحة تحكم المهندس
- **Phase 14**: no requirement headings (cross-cutting)
- **Phase 15**: no requirement headings (cross-cutting)
