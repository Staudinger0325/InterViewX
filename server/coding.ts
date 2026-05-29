import { STRONG_MODEL } from "./config.js";
import { completeCodingPhase, phaseTitleForSession } from "./flow.js";
import { chatJson } from "./llm.js";
import type {
  CodingEvaluation,
  CodingHint,
  CodingQuestion,
  CodingState,
  InterviewSession
} from "./types.js";

export const CODING_BANK: CodingQuestion[] = [
  {
    id: "ml-dpo-length-bias",
    kind: "ml_module",
    source: "DPO/RLHF/InstructGPT/OpenRLHF source-backed practice",
    difficulty: "medium",
    title: "偏好样本长度偏置诊断",
    language: "python",
    timeLimitMinutes: 18,
    prompt:
      "实现 summarize_length_bias(pairs)。输入 pairs 是若干偏好样本，每个元素包含 prompt、chosen、rejected。请统计 chosen/rejected 的字符长度差、长度偏置比例，并返回最可疑的 top_k 样本索引。要求能处理空字符串、缺字段和重复 prompt。",
    starterCode: `from typing import Any, Dict, List\n\n\ndef summarize_length_bias(pairs: List[Dict[str, Any]], top_k: int = 5) -> Dict[str, Any]:\n    \"\"\"\n    Return a dict with:\n    - total: number of valid pairs\n    - avg_chosen_len, avg_rejected_len\n    - avg_len_gap: chosen_len - rejected_len\n    - biased_ratio: ratio where chosen is much longer than rejected\n    - suspicious_indices: top_k original indices sorted by suspiciousness\n    \"\"\"\n    # TODO: implement\n    pass\n`,
    constraints: [
      "不要依赖第三方库。",
      "缺字段时按空字符串处理。",
      "biased_ratio 可按 chosen_len > rejected_len * 1.25 且差值 >= 20 判断。",
      "suspicious_indices 要返回原始输入索引。"
    ],
    expectedSignals: [
      "能定义清晰的数据结构和边界行为。",
      "能处理空样本、重复 prompt、长度为 0 的样本。",
      "能解释为什么长度偏置会影响 DPO/RLHF 训练。"
    ],
    solutionGuide: [
      "遍历样本时保留原始索引，缺字段按空串转字符串处理。",
      "计算 chosen/rejected 长度、gap、长度比例和可疑分数。",
      "biased_ratio 只统计有效 pair；按可疑分数排序返回 top_k 原始索引。"
    ]
  },
  {
    id: "ml-dpo-loss",
    kind: "ml_module",
    source: "DPO/RLHF/InstructGPT/OpenRLHF source-backed practice",
    difficulty: "hard",
    title: "DPO Loss 手写",
    language: "python",
    timeLimitMinutes: 22,
    prompt:
      "用 PyTorch 实现 dpo_loss(policy_chosen_logps, policy_rejected_logps, ref_chosen_logps, ref_rejected_logps, beta)。返回 loss、chosen_rewards、rejected_rewards。重点说明 shape、数值稳定性和 beta 的影响。",
    starterCode: `import torch\nfrom typing import Tuple\n\n\ndef dpo_loss(\n    policy_chosen_logps: torch.Tensor,\n    policy_rejected_logps: torch.Tensor,\n    ref_chosen_logps: torch.Tensor,\n    ref_rejected_logps: torch.Tensor,\n    beta: float = 0.1,\n) -> Tuple[torch.Tensor, torch.Tensor, torch.Tensor]:\n    # TODO: implement\n    pass\n`,
    constraints: [
      "输入 shape 均为 [batch]。",
      "使用 torch.nn.functional.logsigmoid 或等价稳定实现。",
      "reward 建议 detach，避免误导调用方。"
    ],
    expectedSignals: [
      "能写出 policy/ref log-ratio 差。",
      "能说明 beta 与偏离 reference 的强度关系。",
      "能注意 tensor shape、device 和数值稳定性。"
    ],
    solutionGuide: [
      "logits = beta * ((policy_chosen - policy_rejected) - (ref_chosen - ref_rejected))。",
      "loss = -F.logsigmoid(logits).mean()。",
      "chosen/rejected rewards 通常用 beta * (policy_logp - ref_logp).detach()。"
    ]
  },
  {
    id: "ml-preference-conflict-dedup",
    kind: "ml_module",
    source: "DPO/RLHF/InstructGPT/OpenRLHF source-backed practice",
    difficulty: "medium",
    title: "偏好样本冲突检测与去重",
    language: "python",
    timeLimitMinutes: 20,
    prompt:
      "实现 detect_preference_conflicts(records)。records 中每条包含 prompt、chosen_id、rejected_id、source、annotator。请找出同一 prompt 下互相矛盾的偏好边、重复边和按 prompt 聚合的冲突率。",
    starterCode: `from typing import Any, Dict, List\n\n\ndef detect_preference_conflicts(records: List[Dict[str, Any]]) -> Dict[str, Any]:\n    # TODO: implement\n    pass\n`,
    constraints: [
      "缺字段样本跳过并计入 invalid_count。",
      "A 优于 B 与 B 优于 A 视为冲突。",
      "重复边按 prompt/chosen_id/rejected_id 去重。",
      "返回 conflict_prompts、duplicate_count、invalid_count、conflict_ratio。"
    ],
    expectedSignals: [
      "能把偏好 pair 建模为有向边。",
      "能区分重复样本和真实冲突。",
      "能说明冲突样本如何影响奖励模型或 DPO。"
    ],
    solutionGuide: [
      "用 dict[prompt] -> set[(chosen, rejected)] 记录有向边。",
      "插入前检查反向边是否存在；重复边单独计数。",
      "conflict_ratio 可按有冲突 prompt 数 / 有效 prompt 数计算。"
    ]
  },
  {
    id: "ml-reward-pair-accuracy",
    kind: "ml_module",
    source: "DPO/RLHF/InstructGPT/OpenRLHF source-backed practice",
    difficulty: "medium",
    title: "奖励模型 Pairwise Accuracy 分析",
    language: "python",
    timeLimitMinutes: 16,
    prompt:
      "实现 reward_pair_metrics(rows)。每行包含 domain、chosen_score、rejected_score。请输出总体 pairwise accuracy、按 domain 的 accuracy、平均 margin，并找出 margin 最低的样本索引。",
    starterCode: `from typing import Any, Dict, List\n\n\ndef reward_pair_metrics(rows: List[Dict[str, Any]], low_k: int = 5) -> Dict[str, Any]:\n    # TODO: implement\n    pass\n`,
    constraints: [
      "score 缺失或无法转成 float 的样本跳过。",
      "chosen_score > rejected_score 记为正确。",
      "domain 缺失时归为 unknown。",
      "lowest_margin_indices 返回原始索引。"
    ],
    expectedSignals: [
      "能正确处理数值转换和无效样本。",
      "能按 domain 分桶统计。",
      "能解释 margin 分布比单一 accuracy 更有诊断价值。"
    ],
    solutionGuide: [
      "遍历有效行，计算 margin = chosen_score - rejected_score。",
      "维护总体计数和 domain 计数。",
      "按 margin 升序排序返回最危险样本。"
    ]
  },
  {
    id: "ml-eval-contamination",
    kind: "ml_module",
    source: "DPO/RLHF/InstructGPT/OpenRLHF source-backed practice",
    difficulty: "hard",
    title: "评测集污染近重复检测",
    language: "python",
    timeLimitMinutes: 24,
    prompt:
      "实现 find_near_duplicates(train_texts, eval_texts, threshold)。用字符 5-gram Jaccard 近似检测 eval 中可能被 train 污染的样本，返回每个污染样本的 eval 索引、最相似 train 索引和相似度。",
    starterCode: `from typing import Dict, List\n\n\ndef find_near_duplicates(train_texts: List[str], eval_texts: List[str], threshold: float = 0.82) -> List[Dict[str, float]]:\n    # TODO: implement\n    pass\n`,
    constraints: [
      "不要依赖第三方库。",
      "短文本不足 5 个字符时可退化为字符集合。",
      "返回结果按 similarity 降序。",
      "需要处理空字符串。"
    ],
    expectedSignals: [
      "能实现 n-gram 集合和 Jaccard。",
      "能说明近重复检测的复杂度和优化方向。",
      "能联系评测污染对后训练指标的影响。"
    ],
    solutionGuide: [
      "预先计算 train_texts 的 shingles 集合。",
      "对每个 eval 样本扫描 train，计算交并比并保留最大值。",
      "达到阈值才输出，规模大时可引出 MinHash/LSH 优化。"
    ]
  },
  {
    id: "ml-pack-by-length",
    kind: "ml_module",
    source: "DPO/RLHF/InstructGPT/OpenRLHF source-backed practice",
    difficulty: "medium",
    title: "按长度分桶构造训练 Batch",
    language: "python",
    timeLimitMinutes: 18,
    prompt:
      "实现 make_length_buckets(lengths, max_tokens)。给定样本 token 长度列表，把样本索引打包成多个 batch，使每个 batch 的总 token 不超过 max_tokens，并尽量减少 padding 浪费。",
    starterCode: `from typing import List\n\n\ndef make_length_buckets(lengths: List[int], max_tokens: int) -> List[List[int]]:\n    # TODO: implement\n    pass\n`,
    constraints: [
      "返回原始样本索引。",
      "长度 <= 0 的样本跳过。",
      "单个样本长度超过 max_tokens 时单独成 batch。",
      "不要求全局最优，但要解释贪心策略。"
    ],
    expectedSignals: [
      "能按长度排序或分桶。",
      "能保留原始索引。",
      "能说明 packing/bucketing 对吞吐和 padding 的影响。"
    ],
    solutionGuide: [
      "先过滤无效长度并按长度降序或升序排序。",
      "用 first-fit decreasing 或简单累积贪心构造 batch。",
      "返回索引列表，并解释大规模下可按长度桶随机打乱。"
    ]
  },
  {
    id: "ml-training-log-anomaly",
    kind: "ml_module",
    source: "DPO/RLHF/InstructGPT/OpenRLHF source-backed practice",
    difficulty: "hard",
    title: "训练日志异常检测",
    language: "python",
    timeLimitMinutes: 22,
    prompt:
      "实现 detect_training_anomalies(logs)。logs 按 step 升序，每条可能包含 loss、grad_norm、lr、tokens_per_sec。请用滑动窗口检测 loss 突增、grad_norm 异常和吞吐骤降。",
    starterCode: `from typing import Any, Dict, List\n\n\ndef detect_training_anomalies(logs: List[Dict[str, Any]], window: int = 20) -> List[Dict[str, Any]]:\n    # TODO: implement\n    pass\n`,
    constraints: [
      "不要使用第三方库。",
      "缺失字段要跳过对应指标。",
      "返回 step、metric、value、reason。",
      "窗口不足时不要误报。"
    ],
    expectedSignals: [
      "能设计滑窗均值/阈值。",
      "能处理缺字段和早期窗口。",
      "能说明异常后如何关联 batch 样本和 checkpoint。"
    ],
    solutionGuide: [
      "维护最近 window 个有效指标值。",
      "当前 loss 或 grad_norm 显著高于窗口均值时报警，吞吐显著低于均值时报警。",
      "工程上应结合标准差、分位数和连续触发次数降低误报。"
    ]
  },
  {
    id: "lc-lru-cache",
    kind: "leetcode",
    source: "LeetCode Hot 100",
    difficulty: "medium",
    title: "LRU Cache",
    language: "python",
    timeLimitMinutes: 20,
    prompt:
      "实现 LRUCache，支持 get(key) 和 put(key, value)，要求平均 O(1)。容量满时淘汰最近最少使用的 key。请用 Python 写出完整类。",
    starterCode: `class LRUCache:\n    def __init__(self, capacity: int):\n        pass\n\n    def get(self, key: int) -> int:\n        pass\n\n    def put(self, key: int, value: int) -> None:\n        pass\n`,
    constraints: ["get/put 平均 O(1)。", "capacity >= 1。", "get 不存在返回 -1。"],
    expectedSignals: ["能用哈希表 + 双向链表或 OrderedDict。", "能正确更新最近使用顺序。", "能处理覆盖已有 key。"]
    ,
    solutionGuide: [
      "用 OrderedDict 可直接 move_to_end 和 popitem(last=False)。",
      "手写版本用 dict + 双向链表，get/put 后都移动到头部。",
      "put 已存在 key 时更新值并刷新位置，超容量淘汰尾部。"
    ]
  },
  {
    id: "lc-longest-consecutive",
    kind: "leetcode",
    source: "LeetCode Hot 100",
    difficulty: "medium",
    title: "Longest Consecutive Sequence",
    language: "python",
    timeLimitMinutes: 15,
    prompt:
      "给定未排序整数数组 nums，返回最长连续序列长度，要求 O(n)。请写函数 longestConsecutive(nums)。",
    starterCode: `from typing import List\n\n\ndef longestConsecutive(nums: List[int]) -> int:\n    # TODO: implement\n    pass\n`,
    constraints: ["时间复杂度 O(n)。", "需要处理空数组、重复数字和负数。"],
    expectedSignals: ["能用 set 去重。", "只从序列起点开始扩展。", "能解释 O(n) 原因。"],
    solutionGuide: [
      "把数组放入 set 去重。",
      "只在 num - 1 不存在时从 num 开始向后扩展。",
      "每个数字最多被扩展访问一次，因此均摊 O(n)。"
    ]
  },
  {
    id: "lc-top-k-frequent",
    kind: "leetcode",
    source: "LeetCode Hot 100",
    difficulty: "medium",
    title: "Top K Frequent Elements",
    language: "python",
    timeLimitMinutes: 15,
    prompt:
      "给定整数数组 nums 和整数 k，返回出现频率最高的 k 个元素。请写函数 topKFrequent(nums, k)，并说明复杂度。",
    starterCode: `from typing import List\n\n\ndef topKFrequent(nums: List[int], k: int) -> List[int]:\n    # TODO: implement\n    pass\n`,
    constraints: ["1 <= k <= 不同元素个数。", "可以用堆或桶排序。", "需要处理负数和重复元素。"],
    expectedSignals: ["能用 Counter。", "能说清堆 O(n log k) 或桶 O(n)。", "能处理 k 边界。"],
    solutionGuide: [
      "Counter 统计频次。",
      "堆法维护大小为 k 的小根堆；桶法按频次建桶从高到低收集。",
      "Hot 100 面试中桶排序版本更能体现 O(n)。"
    ]
  },
  {
    id: "lc-product-except-self",
    kind: "leetcode",
    source: "LeetCode Hot 100",
    difficulty: "medium",
    title: "Product of Array Except Self",
    language: "python",
    timeLimitMinutes: 15,
    prompt:
      "给定整数数组 nums，返回 answer，其中 answer[i] 等于 nums 除自身以外所有元素的乘积。不能使用除法，要求 O(n)。",
    starterCode: `from typing import List\n\n\ndef productExceptSelf(nums: List[int]) -> List[int]:\n    # TODO: implement\n    pass\n`,
    constraints: ["不能使用除法。", "时间 O(n)。", "除输出数组外尽量 O(1) 额外空间。"],
    expectedSignals: ["能使用前缀积和后缀积。", "能正确处理 0。", "能解释空间复杂度口径。"],
    solutionGuide: [
      "第一遍把 answer[i] 写成 i 左侧乘积。",
      "第二遍从右往左维护 suffix，乘到 answer[i]。",
      "不需要特殊分支处理 0，前后缀自然覆盖。"
    ]
  },
  {
    id: "lc-course-schedule",
    kind: "leetcode",
    source: "LeetCode Hot 100",
    difficulty: "medium",
    title: "Course Schedule",
    language: "python",
    timeLimitMinutes: 20,
    prompt:
      "给定课程数 numCourses 和先修关系 prerequisites，判断是否可以完成所有课程。请写 canFinish(numCourses, prerequisites)。",
    starterCode: `from collections import deque\nfrom typing import List\n\n\ndef canFinish(numCourses: int, prerequisites: List[List[int]]) -> bool:\n    # TODO: implement\n    pass\n`,
    constraints: ["用拓扑排序或 DFS 判环。", "需要处理孤立课程。", "prerequisites[i] = [a, b] 表示学 a 前要学 b。"],
    expectedSignals: ["能正确建图和入度。", "能用队列弹出入度为 0 的点。", "能通过访问数量判断是否有环。"],
    solutionGuide: [
      "建 b -> a 的邻接表和每门课入度。",
      "队列初始化所有入度为 0 的课程。",
      "BFS 后访问数量等于 numCourses 则无环。"
    ]
  },
  {
    id: "lc-merge-intervals",
    kind: "leetcode",
    source: "LeetCode Hot 100",
    difficulty: "medium",
    title: "Merge Intervals",
    language: "python",
    timeLimitMinutes: 14,
    prompt:
      "给定若干区间 intervals，合并所有重叠区间并返回。请写 merge(intervals)。",
    starterCode: `from typing import List\n\n\ndef merge(intervals: List[List[int]]) -> List[List[int]]:\n    # TODO: implement\n    pass\n`,
    constraints: ["先按左端点排序。", "需要处理空列表、相邻或包含关系。", "返回合并后的区间列表。"],
    expectedSignals: ["能排序后线性扫描。", "能正确更新右端点。", "能说明 O(n log n)。"],
    solutionGuide: [
      "按 start 排序。",
      "若当前 start <= merged[-1][1]，合并右端点取 max。",
      "否则开启新区间。"
    ]
  },
  {
    id: "lc-median-two-sorted",
    kind: "leetcode",
    source: "LeetCode Hot 100",
    difficulty: "hard",
    title: "Median of Two Sorted Arrays",
    language: "python",
    timeLimitMinutes: 28,
    prompt:
      "给定两个有序数组 nums1、nums2，返回它们合并后的中位数。目标复杂度 O(log(m+n))，如果时间不够可先写 O(m+n) 并说明优化思路。",
    starterCode: `from typing import List\n\n\ndef findMedianSortedArrays(nums1: List[int], nums2: List[int]) -> float:\n    # TODO: implement\n    pass\n`,
    constraints: ["两个数组不会同时为空。", "目标 O(log(m+n))。", "需要处理奇偶总长度。"],
    expectedSignals: ["能先给出正确 O(m+n) 双指针。", "能说明二分 partition 思路。", "能处理边界哨兵。"],
    solutionGuide: [
      "稳妥实现可先用双指针找到第 k 小。",
      "最优解在较短数组上二分切分位置，使左半最大 <= 右半最小。",
      "用正负无穷处理切在边界的情况。"
    ]
  },
  {
    id: "rag-retrieval-metrics",
    roleIds: ["rag_agent_algorithm"],
    kind: "ml_module",
    source: "DataCamp/GitGood RAG interview guides",
    difficulty: "medium",
    title: "RAG 检索指标计算",
    language: "python",
    timeLimitMinutes: 18,
    prompt:
      "实现 retrieval_metrics(results, gold_ids, k)。results 是按相似度降序的文档 id 列表，gold_ids 是正确证据集合。返回 recall@k、precision@k、MRR 和 hit@k。说明这些指标如何定位 RAG 失败。",
    starterCode: `from typing import Dict, List, Set\n\n\ndef retrieval_metrics(results: List[str], gold_ids: Set[str], k: int = 5) -> Dict[str, float]:\n    # TODO: implement\n    pass\n`,
    constraints: ["gold_ids 为空时指标返回 0。", "需要对重复 doc id 去重但保持顺序。", "MRR 只看第一个命中的 rank。"],
    expectedSignals: ["能正确实现检索指标。", "能解释 recall 低和 precision 低分别意味着什么。", "能联系 rerank、chunk 和 query rewrite。"],
    solutionGuide: [
      "先对 results 稳定去重，再截取 top k。",
      "hit_count = top_k 与 gold_ids 的交集大小；recall 除以 gold_ids 大小，precision 除以 k 或 top_k 长度。",
      "MRR 遍历去重后的结果，首次命中返回 1/rank，否则 0。"
    ]
  },
  {
    id: "rag-chunk-token-budget",
    roleIds: ["rag_agent_algorithm"],
    kind: "ml_module",
    source: "RAG public interview banks and production guides",
    difficulty: "medium",
    title: "按标题和 Token Budget 切分文档",
    language: "python",
    timeLimitMinutes: 20,
    prompt:
      "实现 chunk_markdown(lines, max_tokens, overlap)。输入 Markdown 行列表，尽量按标题边界切块；块 token 数不超过 max_tokens，并保留 overlap 行上下文。可用空格切词近似 token。",
    starterCode: `from typing import List\n\n\ndef chunk_markdown(lines: List[str], max_tokens: int = 220, overlap: int = 1) -> List[str]:\n    # TODO: implement\n    pass\n`,
    constraints: ["标题行以 # 开头。", "超长单行需要单独切分。", "返回块不能全为空。", "overlap 不能造成无限循环。"],
    expectedSignals: ["能优先保持语义边界。", "能处理超长行和空行。", "能说明 chunk 粒度对召回和幻觉的影响。"],
    solutionGuide: [
      "维护当前块和近似 token 计数，遇到标题或超预算时 flush。",
      "flush 后把上一块末尾 overlap 行带入下一块。",
      "超长行可按 max_tokens 切成多个片段，工程上应使用真实 tokenizer。"
    ]
  },
  {
    id: "agent-tool-schema-validator",
    roleIds: ["rag_agent_algorithm"],
    kind: "ml_module",
    source: "LLM/RAG interview hubs and Agent tool-calling practice",
    difficulty: "hard",
    title: "Tool Call 参数校验与错误分类",
    language: "python",
    timeLimitMinutes: 22,
    prompt:
      "实现 validate_tool_call(call, schema)。schema 描述工具名、必填字段、字段类型和枚举值。函数返回 ok、errors、retryable。要求能区分参数缺失、类型错误、未知工具和可重试执行错误。",
    starterCode: `from typing import Any, Dict\n\n\ndef validate_tool_call(call: Dict[str, Any], schema: Dict[str, Any]) -> Dict[str, Any]:\n    # TODO: implement\n    pass\n`,
    constraints: ["不要用第三方库。", "schema 至少包含 name、required、properties。", "类型支持 string/int/number/bool/list/object。", "未知工具不可重试。"],
    expectedSignals: ["能把工具调用做成可审计接口。", "能给出清晰错误码。", "能解释为什么 Agent 不能直接执行未校验参数。"],
    solutionGuide: [
      "先校验 tool name，再遍历 required 字段。",
      "按 properties 的 type 和 enum 做字段检查。",
      "参数类错误通常让模型修正可重试；未知工具、越权或 schema 缺失不可重试。"
    ]
  },
  {
    id: "pretraining-causal-mask",
    roleIds: ["pretraining_algorithm"],
    kind: "ml_module",
    source: "Transformer/LLM interview banks",
    difficulty: "medium",
    title: "Causal Attention Mask 与 Label Mask",
    language: "python",
    timeLimitMinutes: 18,
    prompt:
      "实现 build_causal_mask(seq_len) 和 build_labels(input_ids, ignore_prefix)。前者返回下三角可见矩阵，后者把 prefix 部分 label 设为 -100，用于自回归训练。",
    starterCode: `from typing import List\n\n\ndef build_causal_mask(seq_len: int) -> List[List[int]]:\n    # TODO: implement\n    pass\n\n\ndef build_labels(input_ids: List[int], ignore_prefix: int) -> List[int]:\n    # TODO: implement\n    pass\n`,
    constraints: ["不要依赖第三方库。", "seq_len <= 0 返回空矩阵。", "ignore_prefix 超界时要安全处理。"],
    expectedSignals: ["能解释 causal mask 防信息泄漏。", "能处理 prefix label mask。", "能联系 SFT/预训练目标。"],
    solutionGuide: [
      "mask[i][j] 在 j <= i 时为 1，否则为 0。",
      "labels 复制 input_ids，并把前 max(0, ignore_prefix) 个位置设为 -100。",
      "实际框架中还需处理 batch、padding 和 attention dtype。"
    ]
  },
  {
    id: "pretraining-bpe-trainer-mini",
    roleIds: ["pretraining_algorithm"],
    kind: "ml_module",
    source: "Tokenizer and LLM pretraining interview practice",
    difficulty: "hard",
    title: "简化版 BPE Merge 训练",
    language: "python",
    timeLimitMinutes: 25,
    prompt:
      "实现 train_bpe(corpus, num_merges)。从字符级 token 开始，反复合并出现频率最高的相邻 token pair，返回 merge 列表和最终词表。说明复杂度和工程优化方向。",
    starterCode: `from collections import Counter\nfrom typing import List, Tuple\n\n\ndef train_bpe(corpus: List[str], num_merges: int) -> Tuple[List[Tuple[str, str]], List[str]]:\n    # TODO: implement\n    pass\n`,
    constraints: ["空白可按词分隔。", "需要给每个词加结束符 </w>。", "频次相同时按字典序稳定选择。", "不要依赖第三方库。"],
    expectedSignals: ["能描述 BPE 的核心循环。", "能处理词频。", "能说明真实 tokenizer 的 Unicode 和性能问题。"],
    solutionGuide: [
      "把每个词表示成 token tuple，并统计词频。",
      "每轮统计所有相邻 pair 的加权频次，选择最高 pair。",
      "遍历词表把目标 pair 合并成新 token，最终收集所有 token 得到词表。"
    ]
  },
  {
    id: "pretraining-ngram-dedup",
    roleIds: ["pretraining_algorithm"],
    kind: "ml_module",
    source: "LLM data deduplication practice",
    difficulty: "medium",
    title: "预训练语料近重复检测",
    language: "python",
    timeLimitMinutes: 22,
    prompt:
      "实现 near_duplicate_groups(texts, threshold)。用字符 5-gram Jaccard 对文本做近重复聚类，返回每组重复文本索引。说明为什么预训练去重不能只做完全相同匹配。",
    starterCode: `from typing import List\n\n\ndef near_duplicate_groups(texts: List[str], threshold: float = 0.85) -> List[List[int]]:\n    # TODO: implement\n    pass\n`,
    constraints: ["不要依赖第三方库。", "短文本退化成字符集合。", "每个索引只能属于一个 group。", "只返回大小大于 1 的 group。"],
    expectedSignals: ["能实现 ngram 和 Jaccard。", "能说出 MinHash/LSH 优化。", "能联系评测污染和数据质量。"],
    solutionGuide: [
      "预先计算每条文本的 shingle 集合。",
      "两两比较相似度，超过阈值的用并查集合并。",
      "实际大规模语料应使用 MinHash/LSH、URL 规范化和分域抽样。"
    ]
  },
  {
    id: "infra-token-bucket",
    roleIds: ["ai_infra", "backend_high_concurrency"],
    kind: "ml_module",
    source: "system-design-primer and gateway rate-limiting practice",
    difficulty: "medium",
    title: "多租户 Token Bucket 限流器",
    language: "python",
    timeLimitMinutes: 20,
    prompt:
      "实现 TokenBucketLimiter，按 tenant 维护令牌桶，支持 allow(tenant, cost, now_ms)。要求支持不同租户配额、突发容量和时间推进。",
    starterCode: `from typing import Dict\n\n\nclass TokenBucketLimiter:\n    def __init__(self, rates: Dict[str, float], burst: Dict[str, float]):\n        # TODO: implement\n        pass\n\n    def allow(self, tenant: str, cost: float, now_ms: int) -> bool:\n        # TODO: implement\n        pass\n`,
    constraints: ["rate 单位是 tokens/sec。", "未知 tenant 默认拒绝。", "now_ms 可能重复但不应倒退出错。", "cost <= 0 应拒绝。"],
    expectedSignals: ["能按租户隔离状态。", "能正确计算补充令牌。", "能联系网关限流和 GPU 保护。"],
    solutionGuide: [
      "为每个 tenant 保存 tokens 和 last_ms，初始 tokens=burst。",
      "allow 时按 elapsed * rate 补充，不超过 burst。",
      "tokens 足够则扣减并放行，否则拒绝；注意 now_ms 倒退按 0 elapsed 处理。"
    ]
  },
  {
    id: "infra-continuous-batching-mini",
    roleIds: ["ai_infra"],
    kind: "ml_module",
    source: "vLLM PagedAttention and serving scheduler practice",
    difficulty: "hard",
    title: "简化 Continuous Batching 调度",
    language: "python",
    timeLimitMinutes: 26,
    prompt:
      "实现 schedule_decode_step(running, waiting, max_batch, max_tokens)。running 是正在 decode 的请求，waiting 是待 prefill 请求。每个请求有 id、remaining_tokens、priority。返回本轮 batch ids 和新的队列状态。",
    starterCode: `from typing import Any, Dict, List, Tuple\n\n\ndef schedule_decode_step(\n    running: List[Dict[str, Any]],\n    waiting: List[Dict[str, Any]],\n    max_batch: int,\n    max_tokens: int,\n) -> Tuple[List[str], List[Dict[str, Any]], List[Dict[str, Any]]]:\n    # TODO: implement\n    pass\n`,
    constraints: ["优先保持 running 请求继续 decode。", "batch 数不超过 max_batch。", "本轮 token budget 不超过 max_tokens。", "waiting 按 priority 高优先。"],
    expectedSignals: ["能区分 prefill/decode。", "能兼顾吞吐和公平性。", "能说明 P99 与 batch 策略的关系。"],
    solutionGuide: [
      "先按 running 原顺序选 remaining_tokens > 0 的请求，每个请求本轮消耗 1 token。",
      "剩余 batch slot 可从 waiting 中按 priority 补入。",
      "更新 selected running 的 remaining_tokens，完成请求移除；实际系统还需 KV cache 和抢占策略。"
    ]
  },
  {
    id: "infra-dag-scheduler",
    roleIds: ["ai_infra", "backend_high_concurrency"],
    kind: "ml_module",
    source: "system-design-primer scheduling practice",
    difficulty: "medium",
    title: "任务依赖 DAG 调度",
    language: "python",
    timeLimitMinutes: 18,
    prompt:
      "实现 topo_batches(tasks, deps)。tasks 是任务 id 列表，deps 中 [a,b] 表示 a 完成后才能执行 b。返回可并行执行的批次；如果有环，抛出异常。",
    starterCode: `from collections import deque\nfrom typing import List, Tuple\n\n\ndef topo_batches(tasks: List[str], deps: List[Tuple[str, str]]) -> List[List[str]]:\n    # TODO: implement\n    pass\n`,
    constraints: ["需要包含孤立任务。", "同一批任务按字典序输出。", "遇到未知任务依赖要纳入图中。"],
    expectedSignals: ["能实现拓扑排序。", "能输出并行层。", "能联系训练/数据 pipeline 或后台任务调度。"],
    solutionGuide: [
      "构建邻接表和入度，初始入度 0 的节点进入集合。",
      "每轮取当前所有入度 0 节点作为一个 batch，删除其出边。",
      "处理节点数少于总节点数说明有环。"
    ]
  },
  {
    id: "backend-sliding-window-limiter",
    roleIds: ["backend_high_concurrency"],
    kind: "ml_module",
    source: "system-design-primer and backend interview banks",
    difficulty: "medium",
    title: "滑动窗口限流器",
    language: "python",
    timeLimitMinutes: 18,
    prompt:
      "实现 SlidingWindowLimiter(limit, window_ms)，支持 allow(user_id, now_ms)。要求按用户维度统计窗口内请求数，并能清理过期时间戳。",
    starterCode: `from collections import defaultdict, deque\n\n\nclass SlidingWindowLimiter:\n    def __init__(self, limit: int, window_ms: int):\n        # TODO: implement\n        pass\n\n    def allow(self, user_id: str, now_ms: int) -> bool:\n        # TODO: implement\n        pass\n`,
    constraints: ["limit 和 window_ms 必须为正。", "过期边界按 now_ms - window_ms 之前清理。", "不同用户互不影响。"],
    expectedSignals: ["能实现 deque 窗口。", "能说明内存增长和清理策略。", "能比较固定窗口、滑动窗口和令牌桶。"],
    solutionGuide: [
      "dict[user] -> deque[timestamp] 保存请求时间。",
      "每次 allow 前弹出窗口外 timestamp。",
      "窗口内数量小于 limit 则追加 now_ms 并放行，否则拒绝。"
    ]
  },
  {
    id: "backend-producer-consumer",
    roleIds: ["backend_high_concurrency"],
    kind: "ml_module",
    source: "Java/Go concurrency interview banks",
    difficulty: "hard",
    title: "有界阻塞队列",
    language: "python",
    timeLimitMinutes: 24,
    prompt:
      "用 Python 实现一个线程安全 BoundedBlockingQueue，支持 put、take、size。要求队列满时 put 阻塞，队列空时 take 阻塞，并说明 Java/Go 中可如何实现。",
    starterCode: `from collections import deque\nfrom threading import Condition\nfrom typing import Any\n\n\nclass BoundedBlockingQueue:\n    def __init__(self, capacity: int):\n        # TODO: implement\n        pass\n\n    def put(self, item: Any) -> None:\n        # TODO: implement\n        pass\n\n    def take(self) -> Any:\n        # TODO: implement\n        pass\n\n    def size(self) -> int:\n        # TODO: implement\n        pass\n`,
    constraints: ["capacity >= 1。", "必须处理虚假唤醒，用 while 判断条件。", "size 也要线程安全。"],
    expectedSignals: ["能正确使用 Condition。", "能解释阻塞和唤醒。", "能联系 Java BlockingQueue 或 Go channel。"],
    solutionGuide: [
      "用一个 Condition 保护 deque。",
      "put 在 len(queue) >= capacity 时 wait，成功放入后 notify_all。",
      "take 在空队列时 wait，弹出后 notify_all；size 在锁内读取。"
    ]
  },
  {
    id: "frontend-promise-pool",
    roleIds: ["frontend_react_ts"],
    kind: "ml_module",
    source: "GreatFrontEnd and Frontend Interview Handbook",
    difficulty: "medium",
    title: "Promise 并发池",
    language: "typescript",
    timeLimitMinutes: 20,
    prompt:
      "实现 promisePool(tasks, limit)。tasks 是返回 Promise 的函数数组，最多同时执行 limit 个任务，结果顺序与 tasks 一致。说明失败后继续或中断两种策略。",
    starterCode: `type Task<T> = () => Promise<T>;\n\nexport async function promisePool<T>(tasks: Task<T>[], limit: number): Promise<T[]> {\n  // TODO: implement\n  throw new Error(\"not implemented\");\n}\n`,
    constraints: ["limit <= 0 时抛错。", "结果顺序必须与输入一致。", "不能一次性 Promise.all 所有任务。"],
    expectedSignals: ["能实现并发控制。", "能处理结果顺序和错误。", "能联系前端请求风暴和接口保护。"],
    solutionGuide: [
      "维护 nextIndex 和 running worker 数，worker 循环领取下一个任务。",
      "每个任务完成后写入对应 index 的结果。",
      "简单实现可用 limit 个 worker 并 Promise.all(workers)，错误策略需提前约定。"
    ]
  },
  {
    id: "frontend-event-emitter",
    roleIds: ["frontend_react_ts"],
    kind: "ml_module",
    source: "Frontend Interview Handbook",
    difficulty: "medium",
    title: "EventEmitter 实现",
    language: "typescript",
    timeLimitMinutes: 16,
    prompt:
      "实现 EventEmitter，支持 on、off、once、emit。需要处理监听器执行时取消订阅、once 只触发一次和同一个事件多个回调。",
    starterCode: `type Handler = (...args: unknown[]) => void;\n\nclass EventEmitter {\n  on(event: string, handler: Handler): void {\n    // TODO\n  }\n  off(event: string, handler: Handler): void {\n    // TODO\n  }\n  once(event: string, handler: Handler): void {\n    // TODO\n  }\n  emit(event: string, ...args: unknown[]): void {\n    // TODO\n  }\n}\n`,
    constraints: ["emit 时应复制当前监听器快照。", "off 不存在的 handler 不报错。", "once 包装函数要能被清理。"],
    expectedSignals: ["能设计内部数据结构。", "能处理边界和重入。", "能说明事件总线在 React 中的使用风险。"],
    solutionGuide: [
      "用 Map<string, Set<Handler>> 保存监听器。",
      "once 用包装函数执行后 off 自己，并记录原始 handler 映射便于 off。",
      "emit 前复制数组，避免遍历中修改集合导致行为不稳定。"
    ]
  },
  {
    id: "frontend-virtual-list-range",
    roleIds: ["frontend_react_ts"],
    kind: "ml_module",
    source: "GreatFrontEnd frontend system design practice",
    difficulty: "hard",
    title: "虚拟列表可见区间计算",
    language: "typescript",
    timeLimitMinutes: 22,
    prompt:
      "实现 getVisibleRange(total, itemHeight, viewportHeight, scrollTop, overscan)。返回 start、end、offsetTop、offsetBottom，用于固定行高虚拟列表渲染。",
    starterCode: `type Range = { start: number; end: number; offsetTop: number; offsetBottom: number };\n\nexport function getVisibleRange(\n  total: number,\n  itemHeight: number,\n  viewportHeight: number,\n  scrollTop: number,\n  overscan: number = 2,\n): Range {\n  // TODO: implement\n  throw new Error(\"not implemented\");\n}\n`,
    constraints: ["start/end 为闭区间。", "参数异常时返回空范围 start=0,end=-1。", "需要处理滚动越界。"],
    expectedSignals: ["能计算可见区间和占位高度。", "能处理边界。", "能说明动态行高会复杂在哪里。"],
    solutionGuide: [
      "先 clamp scrollTop 到 [0, total*itemHeight]。",
      "start = floor(scrollTop/itemHeight) - overscan，end = ceil((scrollTop+viewportHeight)/itemHeight) + overscan。",
      "clamp 到合法范围，offsetTop = start*itemHeight，offsetBottom = (total-end-1)*itemHeight。"
    ]
  },
  {
    id: "operator-tile-grid",
    roleIds: ["operator_cuda"],
    kind: "ml_module",
    source: "CUDA/Triton operator engineering practice",
    difficulty: "medium",
    title: "矩阵乘 Tiling 网格推导",
    language: "python",
    timeLimitMinutes: 18,
    prompt:
      "实现 matmul_tile_plan(m, n, k, block_m, block_n, block_k)。返回 grid_m、grid_n、num_programs、k_tiles 和每个输出 tile 的边界 mask 信息，用于 Triton/CUDA matmul kernel 设计说明。",
    starterCode: `from typing import Dict, List, Tuple\n\n\ndef matmul_tile_plan(m: int, n: int, k: int, block_m: int, block_n: int, block_k: int) -> Dict[str, object]:\n    # TODO: implement\n    pass\n`,
    constraints: ["参数 <= 0 时抛 ValueError。", "需要用向上取整计算 tile 数。", "返回 partial_tiles，标出边界 tile 的有效行列范围。"],
    expectedSignals: ["能正确做 shape/tile 推导。", "能说明边界 mask 为什么必要。", "能联系 block size、occupancy 和 Tensor Core tile。"],
    solutionGuide: [
      "ceil_div 可写成 (x + b - 1) // b。",
      "grid_m/grid_n 分别按 m/n 维度切分，k_tiles 按 k 维度切分。",
      "遍历输出 tile，若 end 超过 m/n 就加入 partial_tiles 并记录有效范围。"
    ]
  },
  {
    id: "operator-profile-classifier",
    roleIds: ["operator_cuda"],
    kind: "ml_module",
    source: "Nsight Compute and CUDA profiling practice",
    difficulty: "medium",
    title: "算子 Profile 瓶颈分类",
    language: "python",
    timeLimitMinutes: 20,
    prompt:
      "实现 classify_kernel_profile(metrics)。输入包含 sm_util、memory_util、achieved_occupancy、dram_throughput_pct、registers_per_thread、shared_bank_conflicts 等指标，输出 bottleneck、risk_flags 和 next_actions。",
    starterCode: `from typing import Any, Dict, List\n\n\ndef classify_kernel_profile(metrics: Dict[str, Any]) -> Dict[str, List[str] | str]:\n    # TODO: implement\n    pass\n`,
    constraints: ["缺失指标不能报错。", "至少区分 memory_bound、compute_bound、low_occupancy、bank_conflict、launch_overhead_unknown。", "next_actions 要给出可执行 profile/优化动作。"],
    expectedSignals: ["能用 profile 指标判断瓶颈。", "能处理缺失指标和阈值。", "能说明不能只看单一指标。"],
    solutionGuide: [
      "memory_util/dram_throughput 高且 sm_util 不高可判 memory_bound。",
      "sm_util 高、memory 不高可判 compute_bound；occupancy 低且寄存器多提示 register pressure。",
      "bank conflict 高给 shared memory layout/padding 建议。"
    ]
  },
  {
    id: "operator-numerical-regression",
    roleIds: ["operator_cuda"],
    kind: "ml_module",
    source: "Operator numerical validation practice",
    difficulty: "hard",
    title: "算子数值回归门禁",
    language: "python",
    timeLimitMinutes: 22,
    prompt:
      "实现 numerical_regression(candidate, reference, atol, rtol)。输入两个同形状二维数组，输出 max_abs_error、max_rel_error、failed_indices 和 pass。要求处理 NaN、Inf 和 reference 接近 0 的情况。",
    starterCode: `from math import isfinite\nfrom typing import Dict, List\n\n\ndef numerical_regression(candidate: List[List[float]], reference: List[List[float]], atol: float = 1e-3, rtol: float = 1e-2) -> Dict[str, object]:\n    # TODO: implement\n    pass\n`,
    constraints: ["shape 不一致时抛 ValueError。", "NaN/Inf 一律视为失败。", "relative error 分母要避免除 0。", "failed_indices 最多返回前 20 个。"],
    expectedSignals: ["能实现误差统计。", "能处理非有限值和零分母。", "能说明 atol/rtol 与 dtype、任务指标的关系。"],
    solutionGuide: [
      "双层遍历比较 candidate/reference。",
      "abs_err = abs(a-b)，rel_err = abs_err / max(abs(ref), eps)。",
      "如果 abs_err > atol + rtol * abs(ref) 或出现 NaN/Inf，则记录失败。"
    ]
  },
  {
    id: "sre-burn-rate-alert",
    roleIds: ["sre_devops"],
    kind: "ml_module",
    source: "SRE error budget and Prometheus alerting practice",
    difficulty: "medium",
    title: "多窗口 Burn Rate 告警",
    language: "python",
    timeLimitMinutes: 18,
    prompt:
      "实现 should_page(error_rates, slo_target)。error_rates 包含 5m、30m、1h、6h 的错误率，slo_target 如 0.999。按多窗口 burn rate 判断是否需要立即告警，并返回原因。",
    starterCode: `from typing import Dict\n\n\ndef should_page(error_rates: Dict[str, float], slo_target: float = 0.999) -> Dict[str, object]:\n    # TODO: implement\n    pass\n`,
    constraints: ["错误预算 = 1 - slo_target。", "支持缺失窗口。", "可采用 5m/1h 高 burn rate 和 30m/6h 中 burn rate 两组规则。", "返回 page、burn_rates、reasons。"],
    expectedSignals: ["能把 SLO 转成 error budget。", "能解释短窗口和长窗口组合。", "能避免单点尖峰误报。"],
    solutionGuide: [
      "burn_rate = observed_error_rate / error_budget。",
      "短窗口和长窗口都超过阈值才 page，例如 5m 与 1h 同时高。",
      "缺失窗口不触发对应规则，并在 reasons 中说明。"
    ]
  },
  {
    id: "sre-alert-dedup",
    roleIds: ["sre_devops"],
    kind: "ml_module",
    source: "Observability and incident response practice",
    difficulty: "medium",
    title: "告警聚合去重",
    language: "python",
    timeLimitMinutes: 18,
    prompt:
      "实现 dedup_alerts(alerts, window_sec)。alerts 按时间升序，包含 service、severity、fingerprint、message、ts。请合并同一 fingerprint 在窗口内的告警，输出聚合后的 count、first_ts、last_ts 和代表消息。",
    starterCode: `from typing import Any, Dict, List\n\n\ndef dedup_alerts(alerts: List[Dict[str, Any]], window_sec: int = 300) -> List[Dict[str, Any]]:\n    # TODO: implement\n    pass\n`,
    constraints: ["缺 fingerprint 时用 service+message 兜底。", "不同 severity 不应合并。", "输出按 first_ts 升序。"],
    expectedSignals: ["能设计聚合 key。", "能处理时间窗口和缺字段。", "能联系告警疲劳和事故响应。"],
    solutionGuide: [
      "key = (severity, fingerprint 或 service/message)。",
      "如果新告警与当前聚合 last_ts 差距 <= window_sec，则合并并更新 last_ts/count。",
      "否则开启新的聚合记录。"
    ]
  },
  {
    id: "sre-rollout-plan",
    roleIds: ["sre_devops"],
    kind: "ml_module",
    source: "Kubernetes rollout and capacity planning practice",
    difficulty: "medium",
    title: "滚动发布容量校验",
    language: "python",
    timeLimitMinutes: 20,
    prompt:
      "实现 rollout_batches(total_pods, max_unavailable, max_surge, min_available)。返回每批可更新 pod 数，并判断整个滚动发布过程中容量是否满足 min_available。",
    starterCode: `from typing import Dict, List\n\n\ndef rollout_batches(total_pods: int, max_unavailable: int, max_surge: int, min_available: int) -> Dict[str, object]:\n    # TODO: implement\n    pass\n`,
    constraints: ["参数不能为负。", "每批至少更新 1 个 pod。", "max_surge 可增加临时容量。", "返回 batches、safe、reason。"],
    expectedSignals: ["能把滚动发布参数转成容量约束。", "能处理边界参数。", "能联系 Kubernetes 发布风险。"],
    solutionGuide: [
      "每批更新数通常不超过 max(1, max_unavailable + max_surge)。",
      "最坏可用数约为 total_pods - max_unavailable，若低于 min_available 则不安全。",
      "按批次递减 remaining，记录每批数量。"
    ]
  },
  {
    id: "arch-shard-router",
    roleIds: ["system_architect", "database_engineer"],
    kind: "ml_module",
    source: "Distributed system design practice",
    difficulty: "medium",
    title: "一致性哈希分片路由",
    language: "python",
    timeLimitMinutes: 20,
    prompt:
      "实现 ConsistentHashRouter，支持 add_node、remove_node、route(key)。每个节点有 replicas 个虚拟节点。说明扩容时为什么能减少迁移量。",
    starterCode: `import bisect\nimport hashlib\nfrom typing import Dict, List\n\n\nclass ConsistentHashRouter:\n    def __init__(self, replicas: int = 100):\n        # TODO: implement\n        pass\n\n    def add_node(self, node: str) -> None:\n        # TODO: implement\n        pass\n\n    def remove_node(self, node: str) -> None:\n        # TODO: implement\n        pass\n\n    def route(self, key: str) -> str:\n        # TODO: implement\n        pass\n`,
    constraints: ["replicas >= 1。", "无节点时 route 抛错。", "需要维护有序 hash ring。", "remove 不存在节点不报错。"],
    expectedSignals: ["能实现 hash ring 和二分查找。", "能解释虚拟节点。", "能联系分片、缓存和数据库路由。"],
    solutionGuide: [
      "hash 可用 md5 转整数。",
      "为每个 node#replica 生成虚拟节点，hash 放入有序列表并映射到真实节点。",
      "route 时 bisect_left，越界回到 ring 起点。"
    ]
  },
  {
    id: "arch-idempotency-state",
    roleIds: ["system_architect", "backend_high_concurrency"],
    kind: "ml_module",
    source: "Idempotency and distributed transaction practice",
    difficulty: "medium",
    title: "幂等请求状态机",
    language: "python",
    timeLimitMinutes: 18,
    prompt:
      "实现 IdempotencyStore，支持 begin(key)、succeed(key, result)、fail(key, retryable)。重复 begin 时根据状态返回 should_execute、cached_result 或 retry_after。",
    starterCode: `from typing import Any, Dict\n\n\nclass IdempotencyStore:\n    def __init__(self):\n        # TODO: implement\n        pass\n\n    def begin(self, key: str) -> Dict[str, Any]:\n        # TODO: implement\n        pass\n\n    def succeed(self, key: str, result: Any) -> None:\n        # TODO: implement\n        pass\n\n    def fail(self, key: str, retryable: bool) -> None:\n        # TODO: implement\n        pass\n`,
    constraints: ["状态至少包含 processing、succeeded、failed_retryable、failed_final。", "成功结果要缓存。", "空 key 抛错。"],
    expectedSignals: ["能把幂等做成状态机。", "能区分可重试和终态失败。", "能联系支付/订单/消息消费。"],
    solutionGuide: [
      "begin 首次写 processing 并返回 should_execute=true。",
      "succeeded 返回 cached_result；processing 返回 retry_after 或 in_progress。",
      "failed_retryable 可允许重新执行，failed_final 不再执行。"
    ]
  },
  {
    id: "arch-circuit-breaker",
    roleIds: ["system_architect", "sre_devops"],
    kind: "ml_module",
    source: "Resilience engineering practice",
    difficulty: "medium",
    title: "熔断器状态切换",
    language: "python",
    timeLimitMinutes: 20,
    prompt:
      "实现 CircuitBreaker，支持 allow(now_ms) 和 record(success, now_ms)。包含 closed、open、half_open 三态，按失败阈值、打开时长和半开探测恢复。",
    starterCode: `class CircuitBreaker:\n    def __init__(self, failure_threshold: int, open_ms: int):\n        # TODO: implement\n        pass\n\n    def allow(self, now_ms: int) -> bool:\n        # TODO: implement\n        pass\n\n    def record(self, success: bool, now_ms: int) -> None:\n        # TODO: implement\n        pass\n`,
    constraints: ["closed 下连续失败达到阈值进入 open。", "open 超过 open_ms 后允许一次 half_open 探测。", "half_open 成功回 closed，失败回 open。"],
    expectedSignals: ["能实现状态机。", "能处理时间推进。", "能说明熔断、重试、降级配合。"],
    solutionGuide: [
      "保存 state、failure_count、opened_at。",
      "allow 在 open 且未到时间时拒绝，到时间切 half_open 并允许。",
      "record 根据 state 和 success 更新状态与失败计数。"
    ]
  },
  {
    id: "db-slow-query-classifier",
    roleIds: ["database_engineer"],
    kind: "ml_module",
    source: "SQL optimization practice",
    difficulty: "medium",
    title: "慢 SQL 分类与索引建议",
    language: "python",
    timeLimitMinutes: 20,
    prompt:
      "实现 classify_slow_query(plan)。plan 包含 rows、filtered、using_filesort、using_temporary、possible_keys、key、extra、where_columns、order_by。输出 problem_types 和 index_suggestions。",
    starterCode: `from typing import Any, Dict, List\n\n\ndef classify_slow_query(plan: Dict[str, Any]) -> Dict[str, List[str]]:\n    # TODO: implement\n    pass\n`,
    constraints: ["缺字段要安全处理。", "至少识别 full_scan、low_selectivity、filesort、temporary_table、missing_index。", "索引建议不能重复。"],
    expectedSignals: ["能把执行计划字段转成优化判断。", "能处理缺失和低选择性。", "能说明索引不是唯一手段。"],
    solutionGuide: [
      "key 为空且 rows 大可判 full_scan/missing_index。",
      "filtered 很低提示选择性问题，filesort/temporary 由字段直接判断。",
      "可根据 where_columns + order_by 给联合索引建议，但要提醒结合基数和写入成本。"
    ]
  },
  {
    id: "db-deadlock-detect",
    roleIds: ["database_engineer"],
    kind: "ml_module",
    source: "Transaction lock wait graph practice",
    difficulty: "hard",
    title: "事务等待图死锁检测",
    language: "python",
    timeLimitMinutes: 22,
    prompt:
      "实现 detect_deadlocks(waits)。waits 中每条 [waiting_tx, holding_tx, resource] 表示等待关系。返回所有环路事务和涉及资源。",
    starterCode: `from typing import Dict, List, Tuple\n\n\ndef detect_deadlocks(waits: List[Tuple[str, str, str]]) -> Dict[str, object]:\n    # TODO: implement\n    pass\n`,
    constraints: ["需要处理重复边。", "只返回每个环一次。", "无死锁返回 has_deadlock=false。"],
    expectedSignals: ["能把锁等待建模为有向图。", "能用 DFS 检测环。", "能联系数据库死锁日志和回滚受害者选择。"],
    solutionGuide: [
      "waiting_tx -> holding_tx 建图，并记录边对应 resource。",
      "DFS 用 visiting/visited 检测环，发现回边时截取路径。",
      "对环做排序或 canonical key 去重。"
    ]
  },
  {
    id: "db-data-diff",
    roleIds: ["database_engineer"],
    kind: "ml_module",
    source: "Data migration verification practice",
    difficulty: "medium",
    title: "迁移数据 Diff 校验",
    language: "python",
    timeLimitMinutes: 18,
    prompt:
      "实现 diff_rows(source, target, key)。source/target 是行字典列表，key 是主键字段。返回 missing_in_target、extra_in_target、changed 和 checksum_summary。",
    starterCode: `from typing import Any, Dict, List\n\n\ndef diff_rows(source: List[Dict[str, Any]], target: List[Dict[str, Any]], key: str) -> Dict[str, object]:\n    # TODO: implement\n    pass\n`,
    constraints: ["缺 key 的行计入 invalid_rows。", "changed 要列出主键和不同字段。", "checksum_summary 可用稳定字符串 hash 或计数字段摘要。"],
    expectedSignals: ["能实现迁移校验。", "能处理缺主键和字段差异。", "能说明大规模数据应分批和抽样+全量 checksum。"],
    solutionGuide: [
      "先按 key 建 source_map/target_map。",
      "比较 key 集合得到缺失和多余，交集逐字段比较得到 changed。",
      "checksum 可用排序后的 key/value 字符串累计 hash，工程上应分片并记录断点。"
    ]
  }
];

export function startCodingQuestion(session: InterviewSession): CodingState {
  if (session.coding) {
    return session.coding;
  }
  const questions = selectQuestions(session);
  const now = new Date().toISOString();
  session.coding = {
    questions,
    currentIndex: 0,
    startedAt: now,
    updatedAt: now,
    code: questions[0]?.starterCode ?? "",
    elapsedSec: 0,
    hints: [],
    evaluations: {}
  };
  return session.coding;
}

export function advanceCodingQuestion(session: InterviewSession): CodingState {
  const coding = startCodingQuestion(session);
  const nextIndex = Math.min(coding.currentIndex + 1, coding.questions.length - 1);
  if (nextIndex === coding.currentIndex) {
    return coding;
  }

  const nextQuestion = coding.questions[nextIndex];
  const now = new Date().toISOString();
  coding.currentIndex = nextIndex;
  coding.startedAt = now;
  coding.updatedAt = now;
  coding.code = nextQuestion.starterCode;
  coding.elapsedSec = 0;
  coding.hints = [];
  coding.evaluation = coding.evaluations?.[nextQuestion.id];
  return coding;
}

export function finishCodingPhase(session: InterviewSession): { coding: CodingState; reply: string } {
  const coding = startCodingQuestion(session);
  const evaluatedCount = Object.keys(coding.evaluations ?? {}).length;
  if (!coding.evaluation) {
    throw new Error("请先提交当前编程题评估，再结束编程环节。");
  }

  completeCodingPhase(session);
  const reply =
    evaluatedCount >= 2
      ? "编程环节先到这里。你已经完成了多道题的实现和评估，最后留一点时间给你反问。"
      : "编程环节先到这里。我们已经记录了这道题的代码和评估结果，最后留一点时间给你反问。";
  session.messages.push({
    role: "assistant",
    content: reply,
    createdAt: new Date().toISOString(),
    behavior: "encourage",
    phase: "candidate_questions",
    stage: phaseTitleForSession(session, "candidate_questions"),
    interviewIntent: "candidate_reverse_question"
  });
  session.providerStatus = "qwen";
  return { coding, reply };
}

export async function requestCodingHint(session: InterviewSession, code: string, elapsedSec: number): Promise<CodingHint> {
  const coding = startCodingQuestion(session);
  coding.code = code;
  coding.elapsedSec = elapsedSec;
  coding.updatedAt = new Date().toISOString();
  const question = coding.questions[coding.currentIndex];

  const response = await chatJson<Omit<CodingHint, "createdAt" | "elapsedSec">>({
    model: STRONG_MODEL,
    system: [
      "你是算法面试中的编程题提示智能体。",
      "目标是结合候选人当前代码和用时给思路点拨，不直接给完整答案。",
      "提示 Agent skill：先定位一个最关键缺口，再给下一步动作；不要泄露完整实现、复杂伪代码或测试答案。",
      "低成本规则：每个 JSON 字段都用短句，hint 和 nextStep 各不超过 70 个中文字符。",
      "只输出 JSON。",
      "JSON 字符串内容必须使用中文自然语言；不要在字符串里使用 Markdown、代码块、编号列表或英文追问。"
    ].join("\n"),
    user: JSON.stringify({
      question,
      elapsedSec,
      code,
      hintCount: coding.hints.length,
      resumeAnalysis: session.memory.resumeAnalysis,
      outputSchema: {
        hint: "中文短句，指出当前代码最关键的缺口，但不要给完整答案",
        nextStep: "中文短句，说明下一步该补哪一块",
        severity: "nudge|warning|intervention"
      }
    }),
    temperature: 0.18,
    topP: 0.65,
    maxTokens: 520,
    enableThinking: false,
    timeoutMs: 30000
  });

  const hint: CodingHint = {
    createdAt: new Date().toISOString(),
    elapsedSec,
    hint: cleanText(response.ok && response.data?.hint ? response.data.hint : fallbackHint(question, code)),
    nextStep: cleanText(response.ok && response.data?.nextStep ? response.data.nextStep : "先补齐核心数据结构，再处理边界样例。"),
    severity:
      response.ok &&
      (response.data?.severity === "warning" || response.data?.severity === "intervention" || response.data?.severity === "nudge")
        ? response.data.severity
        : elapsedSec > question.timeLimitMinutes * 45
          ? "warning"
          : "nudge"
  };
  coding.hints.push(hint);
  return hint;
}

export async function submitCodingAnswer(
  session: InterviewSession,
  code: string,
  elapsedSec: number
): Promise<CodingEvaluation> {
  const coding = startCodingQuestion(session);
  coding.code = code;
  coding.elapsedSec = elapsedSec;
  coding.updatedAt = new Date().toISOString();
  const question = coding.questions[coding.currentIndex];

  const response = await chatJson<CodingEvaluation>({
    model: STRONG_MODEL,
    system: [
      "你是算法面试编程题评估智能体。",
      "对于机器学习模块代码，重点评估接口、边界、数据结构、复杂度和后训练业务理解。",
      "对于 LeetCode 题，重点评估正确性、复杂度和边界条件。",
      "评估 Agent skill：只基于提交代码和题目约束判断；先给结论，再指出最高风险缺陷，并给一个技术追问。",
      "低成本规则：不要生成完整参考答案；missingCases 最多 4 条，followUpQuestion 只问一个问题。",
      "只输出 JSON，不要输出 Markdown。",
      "JSON 字符串内容必须全部使用中文；followUpQuestion 也必须是中文技术追问。"
    ].join("\n"),
    user: JSON.stringify({
      question,
      elapsedSec,
      code,
      hintsGiven: coding.hints,
      outputSchema: {
        score: 78,
        correctness: "中文正确性判断",
        codeQuality: "中文代码质量评价",
        complexity: "中文复杂度评价",
        missingCases: ["中文缺失边界"],
        interviewerFeedback: "中文面试官反馈",
        followUpQuestion: "中文追问"
      }
    }),
    temperature: 0.12,
    topP: 0.62,
    maxTokens: 900,
    enableThinking: false,
    timeoutMs: 42000
  });

  const evaluation = response.ok && response.data ? normalizeEvaluation(response.data) : fallbackEvaluation(question, code);
  coding.evaluations = {
    ...(coding.evaluations ?? {}),
    [question.id]: evaluation
  };
  coding.evaluation = evaluation;
  return evaluation;
}

function selectQuestions(session: InterviewSession): CodingQuestion[] {
  const roleSpecific = CODING_BANK.filter((item) => item.roleIds?.includes(session.roleId)).sort((a, b) =>
    roleSpecificRank(a, session.roleId) - roleSpecificRank(b, session.roleId)
  );
  if (roleSpecific.length >= 2) {
    const leetcode = CODING_BANK.find((item) => item.kind === "leetcode");
    return [...roleSpecific.slice(0, 2), ...(leetcode ? [leetcode] : roleSpecific.slice(2, 3))];
  }
  const focus = session.memory.resumeAnalysis?.codingFocus.join(" ") ?? "";
  const wantsMl = /DPO|偏好|评测|后训练|LoRA|数据/i.test(focus + session.candidateProfile);
  const primary = wantsMl ? CODING_BANK.filter((item) => item.kind === "ml_module") : CODING_BANK.filter((item) => item.kind === "leetcode");
  const secondary = CODING_BANK.filter((item) => !primary.includes(item));
  return [...primary.slice(0, 2), ...secondary.slice(0, 1)];
}

function roleSpecificRank(question: CodingQuestion, roleId: string): number {
  if (question.roleIds?.length === 1 && question.roleIds[0] === roleId) {
    return 0;
  }
  return 1;
}

function normalizeEvaluation(value: CodingEvaluation): CodingEvaluation {
  return {
    score: Math.max(0, Math.min(100, Math.round(Number(value.score) || 60))),
    correctness: cleanText(value.correctness || "未能判断完整正确性。"),
    codeQuality: cleanText(value.codeQuality || "代码质量需要进一步说明。"),
    complexity: cleanText(value.complexity || "复杂度未说明清楚。"),
    missingCases: Array.isArray(value.missingCases) ? value.missingCases.slice(0, 6).map(cleanText) : [],
    interviewerFeedback: cleanText(value.interviewerFeedback || "请补充边界条件和复杂度分析。"),
    followUpQuestion: cleanText(value.followUpQuestion || "你会如何为这段代码设计单元测试？")
  };
}

function cleanText(value: string): string {
  return value
    .replace(/```[\s\S]*?```/g, "")
    .replace(/\*\*/g, "")
    .replace(/^\s*[-*]\s+/gm, "")
    .replace(/^\s*\d+[.)、]\s*/gm, "")
    .replace(/\s+/g, " ")
    .trim();
}

function fallbackHint(question: CodingQuestion, code: string): string {
  if (question.id === "lc-lru-cache") {
    return "先明确 O(1) 的核心结构：dict 负责按 key 定位节点，双向链表负责维护最近使用顺序。";
  }
  if (question.id === "lc-longest-consecutive") {
    return "先把 nums 放进 set，只从 num - 1 不存在的位置开始向后扩展。";
  }
  if (!code.trim() || code.includes("pass")) {
    return "先把返回结构和核心统计变量写出来，再处理缺字段和空样本。";
  }
  return "你的方向可以继续，但下一步要补齐边界条件，并说明时间复杂度。";
}

function fallbackEvaluation(question: CodingQuestion, code: string): CodingEvaluation {
  const hasCode = code.replace(/\s+/g, "").length > question.starterCode.replace(/\s+/g, "").length + 20;
  return {
    score: hasCode ? 62 : 35,
    correctness: hasCode ? "已有部分实现，但需要人工继续核验关键边界。" : "基本未完成核心实现。",
    codeQuality: hasCode ? "结构初步可读，仍需补充异常输入处理。" : "代码结构尚未展开。",
    complexity: "需要候选人明确时间和空间复杂度。",
    missingCases: ["空输入", "重复样本", "极端长度差"],
    interviewerFeedback: "请补充核心逻辑、边界处理和复杂度说明。",
    followUpQuestion: "如果输入规模扩大到百万级，你会如何优化内存和耗时？"
  };
}
