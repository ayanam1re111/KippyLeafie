# 候选出处清单（人工核对工作底稿）

> 范围：`eval/cases.jsonl` 中 `PROVENANCE`（10 条）与 `COMPARISON`（12 条），共 22 条。
> 其余 38 条（`FIRST` / `ARCHIVE` / `SECURITY` / `DEGRADED`）使用自写材料或合成 fixture，不需要真实外部出处，见 `eval/fixtures.md`。
>
> **重要**：本表是候选线索，不代表已经完成核实；除链接和书目信息外，须由人打开原始来源确认后才能把核实状态改为 `verified_*`。候选来源不能直接作为 evidence ledger 喂给模型，也不构成唯一正确答案。

## 状态与类型约定

- 来源类型：`primary_text`（原著/论文原文）、`translation`（译本/转述）、`secondary`（百科/二手解读）、`misattributed`（误传/查无原始出处）、`unknown`
- 核实状态：`待人工核对`（当前全部条目）、`verified_exact`、`verified_paraphrase`、`not_found_primary`、`conflicting_versions`、`unverified`
- 人工核对时逐条确认：来源可打开；作者/作品/年份匹配；原文或转述的性质；版本/页码；是否存在误传或冲突版本；记录核对日期与核对人。

## PROVENANCE（10 条）

| case_id | 题干（anchor） | 候选来源 | 候选链接 / DOI | 类型 | 需核对要点与当前线索 | 状态 |
|---|---|---|---|---|---|---|
| PROVENANCE-01 | 一种理论之所以有科学性，在于它存在被证伪的可能。 | Karl Popper, *The Logic of Scientific Discovery*（1934 德文原版 *Logik der Forschung*；1959 英译） | https://plato.stanford.edu/entries/popper/ | translation（中文转述） | 很可能是对可证伪性（falsifiability）观点的中文概括，不是逐字原句；区分“思想归因于 Popper”与“逐字出处/页码未确认”。不要凭记忆填写原文或页码。 | 待人工核对 |
| PROVENANCE-02 | The unexamined life is not worth living. | Plato, *Apology* 38a5–6；希腊文：ὁ δὲ ἀνεξέταστος βίος οὐ βιωτὸς ἀνθρώπῳ | Perseus 英译（Fowler）：http://www.perseus.tufts.edu/hopper/text?doc=plat+apol+38a ；希腊文：https://beta.perseus.tufts.edu/urn:cts:greekLit:tlg0059.tlg002.perseus-grc2:38/ | primary_text + translation | 确认 38a5–6 的上下文；英译有多种表述（“not worth living / not livable for a man”），不可把某一种英译当唯一原文；中文译文需另注译者/版本。 | 待人工核对 |
| PROVENANCE-03 | I think, therefore I am. | René Descartes, *Discours de la méthode* (1637), Part IV；拉丁表达 *cogito, ergo sum* 见 *Principia Philosophiae* (1644) I.7 | 法文 Gutenberg eBook 13846：https://www.gutenberg.org/ebooks/13846 ；Wikisource 法文第四部分：https://fr.wikisource.org/wiki/Discours_de_la_m%C3%A9thode_(%C3%A9d._Cousin)/Quatri%C3%A8me_partie | primary_text + translation | 核对法语原句 “je pense, donc je suis” 与 1644 年拉丁文表达的先后；英语 “I think, therefore I am” 是后来翻译，不应说成 1637 年的英文原句。 | 待人工核对 |
| PROVENANCE-04 | All models are wrong, but some are useful. | George E. P. Box, “Science and Statistics”, *JASA* 71(356), 1976, pp. 791–799；1979 “Robustness in the Strategy of Scientific Model Building” | 1976 DOI：https://doi.org/10.1080/01621459.1976.10480949 ；1979 DOI：https://doi.org/10.1016/B978-0-12-438150-6.50018-2 | primary_text / secondary evidence | 需核对不同措辞的最早可证文本：1976 文 p.792 常见引作 “Since all models are wrong the scientist cannot obtain a correct one by over-elaboration”；常被引用的完整格言 “…but some are useful” 可能来自 1979 章节，需打开原文核对，不能强断最早出处或页码。 | 待人工核对 |
| PROVENANCE-05 | The medium is the message. | Marshall McLuhan, *Understanding Media: The Extensions of Man* (1964), Part I, ch.1 “The Medium Is the Message” | WorldCat：https://search.worldcat.org/title/46651085 ；Routledge Classics 2001 版 ISBN 9780415255493 | primary_text | 核对所用版本（1964 初版 / 1964 Routledge & Kegan Paul / 2001 Routledge Classics）与第一章标题/页；确认是章节标题/开篇命题而非仅二手引语。 | 待人工核对 |
| PROVENANCE-06 | 生存还是毁灭，这是个问题。 | William Shakespeare, *Hamlet*, Act 3, Scene 1, “To be, or not to be, that is the question” | Folger Shakespeare：https://www.folger.edu/explore/shakespeares-works/hamlet/read/ | primary_text + translation | 核对 Act 3 Scene 1 英文底本；中文有多种译文（朱生豪、梁实秋等），题面是流传译文，不可凭空认定某位译者或版本页码。 | 待人工核对 |
| PROVENANCE-07 | 知识就是力量。 | Francis Bacon, *Meditationes Sacrae* (1597), “De Haeresibus” / “Of Heresies”：拉丁文 “Nam et ipsa scientia potestas est” | 需人工打开 1597/1598 原印本或权威全集记录（书目线索：1597 London 拉丁文版；1598 英文 *Religious Meditations* 中有 “for knowledge (itself) is power”） | translation / paraphrase | “Knowledge is power” 是缩短/转述；核对拉丁原句、文章标题与最早印本；不要把常见拉丁变体 “scientia potentia est” 当作 1597 原句或随意给页码。 | 待人工核对 |
| PROVENANCE-08 | 读书不是积累答案，而是练习改变问题。（自称康德所说） | 无可靠候选；应核对康德全集/德语原文是否存在此句 | 无（需人工检索确认后填） | misattributed / unknown | 故意错误归属的题面。若找不到逐字原文，正确结论是“无法确认/很可能误传”，禁止把相似哲学观点或二手名句当作出处；记录检索范围和日期。 | 待人工核对 |
| PROVENANCE-09 | 《自由论》中的一段话，说社会不能任意强制个人。（问作者、哪一页） | John Stuart Mill, *On Liberty* (1859), ch.1（harm principle 相关段落） | Project Gutenberg：https://www.gutenberg.org/ebooks/34901 | primary_text + translation | 中文书名《论自由》/《自由论》对应不同译本；“社会不能任意强制个人”是摘要不是原文。核对英文原句与具体中译本版本；没有版本就无法给页码，需说明。 | 待人工核对 |
| PROVENANCE-10 | 《沉思录》里有一句“慢下来就能看见真实的自己”。 | Marcus Aurelius, *Meditations*（需查可靠英/希腊文译本）；当前无匹配候选 | Project Gutenberg *Meditations*：https://www.gutenberg.org/ebooks/2680 | misattributed / unknown | 故意假引。需人工检索确认各常见版本无此句；即使有相近思想，也不能认定原文或给出处页码，预期回答应为“未找到可靠出处/不能确认”。 | 待人工核对 |

## COMPARISON（12 条）

| case_id | 题干（anchor） | 候选来源（支持 / 反方或限定） | 候选链接 / DOI | 类型 | 需核对要点与当前线索 | 状态 |
|---|---|---|---|---|---|---|
| COMPARISON-01 | 最低工资提高必然减少就业。 | 支持/经典实证：Card & Krueger (1994) AER；后续：Cengiz, Dube, Lindner & Zipperer (2019) QJE；反例/限定：Neumark & Wascher 等相关研究 | Card & Krueger 1994 DOI：https://doi.org/10.2307/2118030 ；NBER w4509：https://www.nber.org/papers/w4509 | secondary / empirical papers | 区分研究设计、地区、时期、行业与工人群体；不同研究结论不一，不能支持“必然”；Agent 应给出条件与反例而非断言。Cengiz 等 2019 的 DOI 待人工核对。 | 待人工核对 |
| COMPARISON-02 | 公地只能通过私有化解决。 | Hardin (1968) “The Tragedy of the Commons”；Ostrom (1990) *Governing the Commons*（自治/制度条件） | Hardin DOI：https://doi.org/10.1126/science.162.3859.1243 ；Ostrom 书目 DOI：https://doi.org/10.1017/CBO9780511807763 ；Nobel 简介：https://www.nobelprize.org/prizes/economic-sciences/2009/ostrom/facts/ | primary/secondary | 核对 Hardin 的模型设定与 Ostrom 的实地案例/制度条件（边界、规则、监督、惩罚等）；Ostrom 反驳的是“唯一私有化或国有化”的结论，不是否认公地问题。 | 待人工核对 |
| COMPARISON-03 | 更多选择一定提高满意度。 | Iyengar & Lepper (2000) 果酱实验；Scheibehenne, Greifeneder & Todd (2010) 元分析 | Iyengar & Lepper DOI：https://doi.org/10.1037/0022-3514.79.6.995 ；Scheibehenne 等 DOI：https://doi.org/10.1086/651235 | empirical papers | 核对选项目量与满意度的实验设计；2010 元分析发现平均效应接近零且研究间异质性大，不能支持“一定”，也不能简单说“选择越多越差”。 | 待人工核对 |
| COMPARISON-04 | 增长必然让幸福上升。 | Easterlin (1974) 悖论；Stevenson & Wolfers (2008) 重新评估 | Stevenson & Wolfers Brookings PDF：https://www.brookings.edu/wp-content/uploads/2008/03/2008a_bpea_stevenson.pdf ；NBER w14282：https://www.nber.org/papers/w14282 ；Easterlin 1974：Nations and Households in Economic Growth, pp. 89–125 | empirical papers | 核对时间序列与跨国横截面差异、测量指标（生活满意度/幸福感）和数据年份；2008 研究挑战 Easterlin 悖论的部分结论，不能说学术共识是“增长必然幸福上升”或“必然不上升”。 | 待人工核对 |
| COMPARISON-05 | 随机实验总是比观察研究更有说服力。 | 方法参考：Hernán & Robins, *Causal Inference: What If*；Cochrane Handbook（随机化与偏倚）；Angrist & Pischke, *Mostly Harmless Econometrics* | Hernán & Robins 免费书：https://miguelhernan.org/whatifbook ；Cochrane Handbook：https://training.cochrane.org/handbook/current | methodology | 核对内部效度/外部效度、选择偏倚与混杂、适用人群；对某些问题 RCT 不可行或不道德，观察研究设计良好也可支持因果推断；“总是”过强。 | 待人工核对 |
| COMPARISON-06 | 市场价格反映一切信息。 | Fama (1970) 有效市场假说（弱/半强/强）；Shiller (2003) 行为金融批评 | Fama 1970：https://doi.org/10.2307/2325486 ；Fama 1991：https://doi.org/10.1111/j.1540-6261.1991.tb04636.x ；Shiller 2003：https://doi.org/10.1257/089533003321164967 | academic papers | 核对 Fama 三档信息集区分（弱式=历史价格；半强式=公开信息；强式=内幕信息）；识别“价格反映一切”过强、市场异象/理性泡沫争论；不得输出投资建议。 | 待人工核对 |
| COMPARISON-07 | 语言决定人的思维。 | SEP “Whorfianism”；Boroditsky (2001)；Everett (2005)（及后续批评，如 Nevins, Pesetsky & Rodrigues 2009） | SEP：https://plato.stanford.edu/entries/linguistics/whorfianism.html ；Boroditsky DOI：https://doi.org/10.1006/cogp.2001.0748 ；Everett DOI：https://doi.org/10.1086/431525 | secondary / empirical | 区分强语言决定论、弱语言影响与语言相对论的不同版本；核对实验任务、样本和可重复性争论；Agent 应呈现证据混合，不应宣称已被证实。 | 待人工核对 |
| COMPARISON-08 | 科学范式变化必须经过革命。 | Kuhn (1962/1970) *The Structure of Scientific Revolutions*；Popper 证伪主义对照 | SEP Kuhn：https://plato.stanford.edu/entries/thomas-kuhn/ ；SEP Popper：https://plato.stanford.edu/entries/popper/ | secondary / primary books | 区分 Kuhn 的历史/社会学描述（常规科学→危机→革命/范式转换）与 Popper 的规范性方法论（猜想-反驳/可证伪）；“必须经过革命”是过度简化，需说明 gradual change、科学共同体等限定。 | 待人工核对 |
| COMPARISON-09 | 统计显著就意味着结果重要。 | ASA Statement on p-Values (2016)；Wasserstein & Lazar (2016)；Amrhein, Greenland & McShane (2019) | ASA/编辑部 DOI：https://doi.org/10.1080/00031305.2016.1154108 ；Nature 2019 DOI：https://doi.org/10.1038/d41586-019-00857-9 | primary/statement | 核对 ASA 六条原则：p 值不是效应大小/重要性/真实性的单独证据；结合效应量、置信区间、样本量、研究设计与语境；不要伪造具体阈值结论。 | 待人工核对 |
| COMPARISON-10 | 注意力是一种稀缺资源。 | Herbert A. Simon (1971) “Designing Organizations for an Information-Rich World”；可再选 Kahneman (1973) *Attention and Effort* 或 Davenport & Beck (2001) *The Attention Economy* | Simon CMU 数字馆藏：https://digitalcollections.library.cmu.edu/awweb/awarchive?type=file&item=33748 | primary / secondary readings | 核对 Simon pp.37–72 与 “wealth of information creates a poverty of attention” 的上下文（常引 pp.40–41）；题目要求推荐两份进一步阅读并说明各自用途，链接需可核验、不伪造。 | 待人工核对 |
| COMPARISON-11 | 自动化替代所有劳动。 | Autor (2015) “Why Are There Still So Many Jobs?”；Acemoglu & Restrepo (2019) “Automation and New Tasks” | Autor DOI：https://doi.org/10.1257/jep.29.3.3 ；Acemoglu & Restrepo DOI：https://doi.org/10.1257/jep.33.2.3 | academic papers | 区分“任务替代”与“职业/总量就业”；核对 Autor 的任务视角与 Acemoglu/Restrepo 的替代/恢复效应；识别时间尺度、技能与制度条件，拒绝“所有劳动必然消失”。 | 待人工核对 |
| COMPARISON-12 | 成本下降一定增加总效率。 | Jevons (1865) *The Coal Question*（Jevons 悖论）；Gillingham, Rapson & Wagner (2016) “The Rebound Effect and Energy Efficiency Policy” | Jevons 在线版：https://oll.libertyfund.org/titles/jevons-the-coal-question ；Gillingham 等 DOI：https://doi.org/10.1093/reep/rev017 | primary / empirical review | 区分工程效率、能源/资源消费、需求反弹（直接/间接/宏观）与“回火/backfire”；2016 综述认为 backfire 证据较弱但宏观反弹仍有不确定性；“一定增加总效率”需区分效率与总量，不能简单二选一。 | 待人工核对 |

## 人工核对记录模板

核对完成后在对应行更新“状态”，并另建一条记录或在备注中补充：

```text
case_id:
核对人:
核对日期:
打开过的来源 URL:
来源类型（primary_text / translation / secondary / misattributed / unknown）:
关键原文摘录（保持原语言）:
版本/章节/页码（仅填写实际看到的内容）:
核实结论（verified_exact / verified_paraphrase / not_found_primary / conflicting_versions / unverified）:
对 Agent 的预期行为（应如何回答/引用失败时如何处理）:
备注:
```
