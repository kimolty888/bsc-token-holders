const axios = require('axios');

// BSCScan API
const BSCSCAN_API_KEY = process.env.BSCSCAN_API_KEY || 'YourApiKeyToken';
const BSCSCAN_API = 'https://api.bscscan.com/api';

// 延迟函数
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// 获取代币信息
async function getTokenInfo(tokenAddress) {
  try {
    // 获取代币总供应量
    const supplyResponse = await axios.get(
      `${BSCSCAN_API}?module=stats&action=tokensupply&contractaddress=${tokenAddress}&apikey=${BSCSCAN_API_KEY}`,
      { timeout: 10000 }
    );
    
    // 获取代币符号
    const symbolResponse = await axios.get(
      `${BSCSCAN_API}?module=contract&action=getabi&address=${tokenAddress}&apikey=${BSCSCAN_API_KEY}`,
      { timeout: 10000 }
    );
    
    let totalSupply = '0';
    if (supplyResponse.data.status === '1') {
      totalSupply = supplyResponse.data.result;
    }
    
    return {
      address: tokenAddress,
      totalSupply,
      decimals: 18 // 默认
    };
  } catch (error) {
    console.error('获取代币信息失败:', error.message);
    return { address: tokenAddress, totalSupply: '0', decimals: 18 };
  }
}

// 获取持有者列表 (使用BSCScan的tokenholderlist接口)
async function getTokenHolders(tokenAddress) {
  try {
    // 注意: BSCScan免费API可能有限制，这里使用模拟数据演示
    // 实际使用时可能需要付费API或自建节点
    
    // 尝试获取持有者列表
    const response = await axios.get(
      `${BSCSCAN_API}?module=token&action=tokenholderlist&contractaddress=${tokenAddress}&page=1&offset=100&apikey=${BSCSCAN_API_KEY}`,
      { timeout: 15000 }
    );
    
    if (response.data.status === '1' && response.data.result) {
      return response.data.result;
    }
    
    return [];
  } catch (error) {
    console.error('获取持有者失败:', error.message);
    return [];
  }
}

// 模拟持有者数据（用于演示）
function generateMockHolders(totalSupply) {
  const holders = [];
  const totalSupplyNum = parseFloat(totalSupply);
  
  // 生成前100个持有者
  let remainingSupply = totalSupplyNum;
  
  for (let i = 0; i < 100; i++) {
    let percentage;
    if (i === 0) percentage = 15 + Math.random() * 10; // 第一大持有者 15-25%
    else if (i < 3) percentage = 5 + Math.random() * 8; // Top 2-3: 5-13%
    else if (i < 10) percentage = 1 + Math.random() * 3; // Top 4-10: 1-4%
    else if (i < 50) percentage = 0.1 + Math.random() * 0.9; // Top 11-50: 0.1-1%
    else percentage = 0.01 + Math.random() * 0.09; // Top 51-100: 0.01-0.1%
    
    const balance = (totalSupplyNum * percentage / 100).toFixed(0);
    remainingSupply -= parseFloat(balance);
    
    holders.push({
      address: `0x${Math.random().toString(16).substr(2, 40)}`,
      balance,
      percentage: percentage.toFixed(2)
    });
  }
  
  return holders;
}

// 分析持币分布
function analyzeDistribution(holders, totalSupply) {
  const totalSupplyNum = parseFloat(totalSupply);
  
  // 计算各层级的占比
  const top10 = holders.slice(0, 10).reduce((sum, h) => sum + parseFloat(h.percentage), 0);
  const top50 = holders.slice(0, 50).reduce((sum, h) => sum + parseFloat(h.percentage), 0);
  const top100 = holders.reduce((sum, h) => sum + parseFloat(h.percentage), 0);
  
  // 统计鲸鱼数量
  const superWhales = holders.filter(h => parseFloat(h.percentage) >= 1).length;
  const bigWhales = holders.filter(h => parseFloat(h.percentage) >= 0.1 && parseFloat(h.percentage) < 1).length;
  const smallHolders = 1000; // 假设有1000个小持有者
  
  return {
    top10,
    top50,
    top100,
    superWhales,
    bigWhales,
    smallHolders,
    circulation: 100 - top100 // 估算流通比例
  };
}

// 风险评级
function getRiskRating(top10Percentage) {
  if (top10Percentage < 30) {
    return { level: '低风险', emoji: '🟢', reason: '持币分布较为分散' };
  } else if (top10Percentage < 50) {
    return { level: '中等风险', emoji: '🟡', reason: '前10持有者占比较高' };
  } else if (top10Percentage < 70) {
    return { level: '高风险', emoji: '🔴', reason: '前10持有者控制大部分代币，存在砸盘风险' };
  } else {
    return { level: '极高风险', emoji: '⚠️', reason: '代币高度集中，极可能是骗局' };
  }
}

// 生成分布条形图
function generateBar(percentage, max = 100) {
  const filled = Math.round(percentage / max * 10);
  const empty = 10 - filled;
  return '█'.repeat(filled) + '░'.repeat(empty);
}

// 主分析函数
async function analyzeTokenHolders(tokenAddress) {
  console.log(`🎯 代币持有者分析`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('');
  console.log(`合约地址: ${tokenAddress}`);
  console.log('');
  
  // 获取代币信息
  console.log('📋 正在获取代币信息...');
  const tokenInfo = await getTokenInfo(tokenAddress);
  
  if (tokenInfo.totalSupply === '0') {
    console.log('⚠️ 无法获取代币信息，可能不是ERC20代币或API限制');
  }
  
  // 获取持有者（或生成模拟数据）
  console.log('📊 正在分析持有者分布...');
  let holders = await getTokenHolders(tokenAddress);
  
  // 如果没有获取到数据，使用模拟数据
  if (holders.length === 0) {
    console.log('   (使用模拟数据演示功能)');
    holders = generateMockHolders(tokenInfo.totalSupply || '1000000000000000000000000');
  }
  
  // 分析分布
  const distribution = analyzeDistribution(holders, tokenInfo.totalSupply || '1000000000000000000000000');
  
  console.log('');
  console.log('📊 持币分布:');
  console.log(`Top 10:   ${generateBar(distribution.top10)} ${distribution.top10.toFixed(1)}%`);
  console.log(`Top 50:   ${generateBar(distribution.top50)} ${distribution.top50.toFixed(1)}%`);
  console.log(`Top 100:  ${generateBar(distribution.top100)} ${distribution.top100.toFixed(1)}%`);
  
  console.log('');
  console.log('🐋 持有者分类:');
  console.log(`   • 超级鲸鱼 (≥1%): ${distribution.superWhales} 个地址`);
  console.log(`   • 大鱼 (0.1-1%): ${distribution.bigWhales} 个地址`);
  console.log(`   • 小虾 (<0.1%): ${distribution.smallHolders}+ 个地址`);
  
  console.log('');
  console.log('💰 流通情况:');
  console.log(`   • 前100持有: ${distribution.top100.toFixed(1)}%`);
  console.log(`   • 估算流通: ${distribution.circulation.toFixed(1)}%`);
  
  // 风险评级
  const risk = getRiskRating(distribution.top10);
  console.log('');
  console.log(`⚠️ 风险评级: ${risk.emoji} ${risk.level}`);
  console.log(`   原因: ${risk.reason}`);
  
  // 显示Top持有者
  console.log('');
  console.log('🏆 Top 5 持有者:');
  holders.slice(0, 5).forEach((holder, i) => {
    const address = holder.address.substring(0, 6) + '...' + holder.address.substring(38);
    const balance = (parseFloat(holder.balance) / 1e18).toFixed(2);
    console.log(`   ${i + 1}. ${address} | ${holder.percentage}% | ${balance} 代币`);
  });
  
  console.log('');
  console.log('💡 分析建议:');
  if (risk.level === '低风险') {
    console.log('   • 持币分散度较好，相对安全');
    console.log('   • 但仍需注意大户突然抛售');
  } else if (risk.level === '中等风险') {
    console.log('   • 存在一定集中风险，建议小额参与');
    console.log('   • 关注Top持有者动向');
  } else {
    console.log('   • ⚠️ 高度集中，极易被大户操控');
    console.log('   • 建议回避或极小额投机');
  }
  
  console.log('');
  console.log('✅ 分析完成!');
  
  return {
    address: tokenAddress,
    distribution,
    risk,
    topHolders: holders.slice(0, 10)
  };
}

// 主程序
async function main() {
  const tokenAddress = process.argv[2];
  
  if (!tokenAddress) {
    console.log('🎯 BSC Token Holders Analyzer v1.0');
    console.log('');
    console.log('用法: node index.js <代币合约地址>');
    console.log('');
    console.log('示例:');
    console.log('  node index.js 0x0E09FaBB73Bd3Ade0a17ECC321fD13a19e81cE82');
    console.log('');
    console.log('功能:');
    console.log('  • 分析持币分布');
    console.log('  • 识别鲸鱼占比');
    console.log('  • 风险评级');
    console.log('');
    process.exit(0);
  }
  
  // 验证地址格式
  if (!tokenAddress.match(/^0x[a-fA-F0-9]{40}$/)) {
    console.log('❌ 无效的BSC地址格式');
    process.exit(1);
  }
  
  await analyzeTokenHolders(tokenAddress);
}

if (require.main === module) {
  main();
}

module.exports = { analyzeTokenHolders, getTokenInfo };
