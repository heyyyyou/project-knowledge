---
title: <NNN-主题>
type: incident
status: active
domain: <项目分域>
last_verified: YYYY-MM-DD
related: []
---

# <编号>-<主题>（故障案例）

## 1. ID / 时间

唯一编号、发生时间、发现方式。

## 2. 现象（Symptom）

用户观察到的行为，**不带归因**。

## 3. 环境（Environment）

版本、平台、形态（桌面/Web/渠道等）。

## 4. 最初假设（Initial Hypotheses）

排查开始时的方向——**包括后来被排除的**（高复用价值）。

## 5. 排查过程（Investigation）

时间序：查了什么、证据、排除、转向。给日志字段/文件/符号。

## 6. 根因（Root Cause）

最终根因 + 证据等级。

## 7. 修复（Resolution）

改了什么（行为级）；开关/兼容逻辑。

## 8. 回归测试（Regression）

测试路径/用例名；仍欠则写明。

## 9. 经验（Lessons）

这类现象先查什么；什么信号能快速排除某方向。

## 10. 代码定位（必填）与关联

相关 Flow / Playbook / 正式 docs（可读路径）。
