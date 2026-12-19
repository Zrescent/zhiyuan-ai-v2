export interface Job {title:string,major:string,task:string,scope:string,source:string,median:number,options:number[],mock:boolean,quote?:string}
export const jobs:Job[]=[
{title:'应用开发工程师',major:'软件工程',task:'把订单需求拆成接口，编写测试并排查线上故障。',scope:'虚构 A 城 · 2026 本科应届 · 21 人 · 税前月基本工资中位数，不含奖金',source:'内部合成题 S01',median:8500,options:[6200,8500,12500],mock:true},
{title:'自动化调试工程师',major:'自动化',task:'在车间调试控制器，复现传感器异常，交付维护手册。',scope:'虚构 B 城 · 2026 本科应届 · 15 人 · 税前月基本工资中位数，不含奖金',source:'内部合成题 S02',median:7200,options:[7200,9600,11200],mock:true}]
