export const roles = { student: '在校生', teacher: '老师', alumni: '已毕业校友' };

function sample(id, title, company, city, salary, keywords, jd) {
  return { _id: id, title, company, city, salary, jd, demo: true,
    skills: keywords.split(' ').map(name => ({ name, weight: 1 })) };
}

export const samples = [
  sample('hw', '智能硬件检测调试工程师', '星桥智能', '深圳', '1–15K', '电路分析 示波器 硬件调试', '负责智能设备样机检测、故障定位和调试，整理测试报告。'),
  sample('front', '前端开发工程师', '青禾数字', '杭州', '10–16K', 'JavaScript React CSS', '开发校园服务平台，优化移动端体验，参与组件库建设。'),
  sample('embed', '嵌入式软件工程师', '拓芯电子', '深圳', '12–18K', 'C STM32 Linux', '编写传感器驱动，配合硬件团队联调和验证。'),
  sample('data', '数据分析师', '云汀科技', '上海', '9–14K', 'SQL Python Excel', '分析产品使用数据，维护业务报表并提出优化建议。'),
  sample('back', 'Java 后端开发工程师', '青禾数字', '广州', '11–17K', 'Java Spring MySQL', '开发业务接口，参与数据库设计和服务维护。'),
  sample('test', '软件测试工程师', '拓芯电子', '成都', '7–12K', 'Python SQL 自动化测试', '编写测试用例和自动化脚本，跟踪缺陷修复。'),
  sample('design', 'UI 设计师', '林间设计', '杭州', '8–13K', 'Figma 交互设计 原型设计', '参与产品原型、视觉规范和移动端界面设计。'),
  sample('algo', '算法工程师', '星桥智能', '北京', '15–22K', 'Python PyTorch 机器学习', '参与工业视觉检测模型的训练、评估与部署。')
];

export const batch = [
  sample('pcb', '硬件测试工程师', '微光仪器', '深圳', '8–13K', '示波器 PCB 电路分析', '验证电路板性能，协助研发人员排查硬件问题。'),
  sample('vue', 'Web 前端开发工程师', '远山网络', '南京', '9–15K', 'JavaScript Vue CSS', '开发企业服务后台，完成接口联调和页面适配。'),
  sample('ops', '产品运营专员', '云汀科技', '武汉', '6–10K', 'Excel 用户调研 数据分析', '策划用户活动，整理反馈并跟踪运营指标。')
];
