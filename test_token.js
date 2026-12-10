const axios = require('axios');
require('dotenv').config({ override: true });

const API_BASE = 'https://sagi-whatsapp-bot.vercel.app';

async function test() {
  try {
    const { data } = await axios.post(`${API_BASE}/api/premium`, {
      action: 'status',
      phone: '919749176863',
      serial: 'R9ZL406XJPW'
    }, {
      headers: {
        'Authorization': 'Bearer TEST_TOKEN_123'
      }
    });
    console.log(data);
  } catch (e) {
    console.log(e.response ? e.response.data : e.message);
  }
}
test();
