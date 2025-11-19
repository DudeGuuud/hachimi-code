# 3D 绑定与动画指南 (3D Rigging & Animation Guide)

给猫咪模型绑定骨骼并制作动画是一个有趣的过程。以下是使用 **Blender**（最流行的免费开源 3D 软件）进行操作的简要指南。

## 1. 准备工作 (Preparation)
- **下载 Blender**: 确保安装了最新版本的 Blender。
- **导入模型**: 打开 Blender，使用 `File > Import > glTF 2.0` 导入你的猫咪模型 (`.glb` 或 `.gltf`)。

## 2. 骨骼绑定 (Rigging)
绑定是给模型添加“骨架”的过程，这样你才能控制它动起来。

### 步骤：
1.  **创建骨架 (Armature)**:
    *   按 `Shift + A`，选择 `Armature`。
    *   在属性面板中，勾选 `Viewport Display > In Front`，这样骨头会一直显示在模型前面。
2.  **挤出骨头 (Extrude Bones)**:
    *   进入 `Edit Mode` (Tab键)。
    *   从脊柱开始，按 `E` 键挤出新的骨头。
    *   **关键部位**:
        *   **脊柱 (Spine)**: 身体躯干。
        *   **头部 (Head)**: 连接在脊柱末端。
        *   **四肢 (Legs)**: 前腿和后腿（注意猫的后腿有飞节，结构类似“反向膝盖”）。
        *   **尾巴 (Tail)**: 多段骨头以实现流畅弯曲。
3.  **蒙皮 (Skinning/Weight Painting)**:
    *   回到 `Object Mode`。
    *   先选择**模型**，按住 Shift 再选择**骨架**。
    *   按 `Ctrl + P`，选择 `With Automatic Weights`。Blender 会自动计算骨头对模型的影响。
    *   **测试**: 选择骨架进入 `Pose Mode`，旋转骨头看模型是否跟随移动。如果变形奇怪，需要进入 `Weight Paint` 模式手动调整权重。

## 3. 制作动画 (Animation)
有了骨架后，就可以制作动画了（如：哈气、待机、走路）。

### 步骤：
1.  **进入动画工作区**: 点击顶部的 `Animation` 标签页。
2.  **姿态模式 (Pose Mode)**: 选择骨架，进入 `Pose Mode`。
3.  **关键帧 (Keyframes)**:
    *   移动/旋转骨头到想要的姿势。
    *   全选骨头 (`A`)，按 `I` 键插入关键帧 (通常选择 `Location, Rotation & Scale`)。
    *   在时间轴上移动时间指针，摆出下一个姿势，再按 `I` 插入关键帧。
4.  **动作编辑器 (Action Editor)**:
    *   在 `Dope Sheet` 面板中，将模式切换为 `Action Editor`。
    *   点击 `New` 创建一个新动作，命名为 `Idle` (待机) 或 `Hiss` (哈气)。
    *   为每个动画片段（Idle, Walk, Jump）创建独立的 Action。
    *   **重要**: 点击每个 Action 旁边的“盾牌”图标 (Fake User)，确保未使用的动画不会被删除。

## 4. 导出到 Web (Export to Web)
1.  **NLA 轨道 (Non-Linear Animation)**:
    *   为了确保所有动画都能被导出，建议将每个 Action 推入 NLA 轨道 (在 NLA Editor 中操作)。
2.  **导出 glTF**:
    *   `File > Export > glTF 2.0 (.glb/.gltf)`。
    *   **设置**:
        *   勾选 `Include > Selected Objects` (如果只导出了选中的)。
        *   在 `Animation` 选项卡下，确保勾选 `Export Deformation Bones` 和 `Group by NLA Track` (或直接导出 Actions)。
3.  **代码调用**:
    *   在 React/Three.js 代码中，使用 `THREE.AnimationMixer` 来播放这些动画。
    *   `gltf.animations` 数组会包含你导出的所有动作。

## 推荐教程
*   搜索关键词: "Blender Cat Rigging Tutorial", "Blender Low Poly Animal Animation".
*   YouTube 频道推荐: Grant Abbitt, Blender Guru (基础).
