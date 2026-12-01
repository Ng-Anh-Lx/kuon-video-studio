const DEFAULT_SUPABASE_ORIGIN = 'https://djxchlkohzoofcmbvurb.supabase.co';
const SUPABASE_ORIGIN = (process.env.SUPABASE_URL || DEFAULT_SUPABASE_ORIGIN).replace(/\/+$/, '');
const OPENAI_ENDPOINT = 'https://api.openai.com/v1/responses';
const DEFAULT_MODEL = 'gpt-6-luna';
const DAILY_LIMIT = 20;

const TEMPLATE_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    name: { type: 'string' },
    tag: { type: 'string' },
    description: { type: 'string' },
    category: { type: 'string', enum: ['studio', 'game'] },
    visual: { type: 'string', enum: ['visual-birthday', 'visual-travel', 'visual-memory', 'visual-lienquan'] },
    art: { type: 'string', enum: ['art-1', 'art-2', 'art-3', 'art-game'] },
    scenes: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          kicker: { type: 'string' },
          title: { type: 'string' },
          caption: { type: 'string' },
          duration: { type: 'integer' }
        },
        required: ['kicker', 'title', 'caption', 'duration']
      }
    }
  },
  required: ['name', 'tag', 'description', 'category', 'visual', 'art', 'scenes']
};

const SUPPORT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    reply: { type: 'string' },
    suggestion: {
      anyOf: [
        {
          type: 'object',
          additionalProperties: false,
          properties: {
            title: { type: 'string' },
            caption: { type: 'string' }
          },
          required: ['title', 'caption']
        },
        { type: 'null' }
      ]
    }
  },
  required: ['reply', 'suggestion']
};

function reply(res, status, data) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  return res.status(status).json(data);
}

function text(value, maxLength) {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : '';
}

function getRequestBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    try { return JSON.parse(req.body); } catch { return null; }
  }
  return null;
}

function getBearer(req) {
  const value = req.headers?.authorization || req.headers?.Authorization || '';
  const match = /^Bearer\s+(.+)$/i.exec(value);
  return match?.[1] || '';
}

async function supabaseRequest(path, token, publishableKey, options = {}) {
  const response = await fetch(`${SUPABASE_ORIGIN}${path}`, {
    ...options,
    headers: {
      apikey: publishableKey,
      Authorization: `Bearer ${token}`,
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers
    },
    signal: AbortSignal.timeout(8000)
  });
  const data = await response.json().catch(() => null);
  return { response, data };
}

async function authenticate(token, publishableKey) {
  const { response, data } = await supabaseRequest('/auth/v1/user', token, publishableKey);
  if (!response.ok || !data?.id) return null;
  return data;
}

async function isAdmin(token, publishableKey) {
  const { response, data } = await supabaseRequest(
    '/rest/v1/rpc/is_current_user_admin',
    token,
    publishableKey,
    { method: 'POST', body: '{}' }
  );
  return response.ok && data === true;
}

async function reserveDailyQuota(token, publishableKey) {
  return supabaseRequest(
    '/rest/v1/rpc/reserve_ai_quota',
    token,
    publishableKey,
    { method: 'POST', body: '{}' }
  );
}

async function settleDailyQuota(reservationId, succeeded) {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const response = await fetch(`${SUPABASE_ORIGIN}/rest/v1/rpc/settle_ai_quota`, {
    method: 'POST',
    headers: {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ p_reservation_id: reservationId, p_succeeded: succeeded }),
    signal: AbortSignal.timeout(8000)
  });
  const data = await response.json().catch(() => null);
  return { response, data };
}

function outputText(response) {
  if (typeof response?.output_text === 'string') return response.output_text;
  for (const item of response?.output || []) {
    for (const part of item?.content || []) {
      if (part?.type === 'output_text' && typeof part.text === 'string') return part.text;
    }
  }
  return '';
}

function validTemplate(template, request) {
  if (!template || typeof template !== 'object') return null;
  const scenes = Array.isArray(template.scenes) ? template.scenes : [];
  if (scenes.length !== request.sceneCount) return null;
  const normalizedScenes = scenes.map((scene) => {
    const duration = Number(scene.duration);
    return {
      kicker: text(scene.kicker, 60),
      title: text(scene.title, 70),
      caption: text(scene.caption, 140),
      duration: Number.isInteger(duration) ? Math.max(2, Math.min(8, duration)) : 3
    };
  });
  if (normalizedScenes.some((scene) => !scene.title)) return null;

  const game = request.category === 'game';
  const visualOptions = game
    ? ['visual-lienquan']
    : ['visual-birthday', 'visual-travel', 'visual-memory'];
  const artOptions = game ? ['art-game'] : ['art-1', 'art-2', 'art-3'];
  const name = text(template.name, 70);
  if (!name) return null;
  const tagBase = text(template.tag, 33).replace(/\s*·\s*(9:16|1:1|16:9)\s*$/i, '').trim();
  const tag = `${tagBase || (game ? 'LIÊN QUÂN' : 'MẪU AI')} · ${request.aspectRatio}`.slice(0, 40);
  return {
    name,
    tag,
    description: text(template.description, 180) || 'Khuôn edit được tạo từ ý tưởng của bạn.',
    category: request.category,
    visual: visualOptions.includes(template.visual) ? template.visual : visualOptions[0],
    art: artOptions.includes(template.art) ? template.art : artOptions[0],
    scenes: normalizedScenes
  };
}

function validSupport(result) {
  if (!result || typeof result !== 'object') return null;
  const replyText = text(result.reply, 1800);
  if (!replyText) return null;
  let suggestion = null;
  if (result.suggestion && typeof result.suggestion === 'object') {
    const title = text(result.suggestion.title, 70);
    const caption = text(result.suggestion.caption, 140);
    if (title || caption) suggestion = { title, caption };
  }
  return { reply: replyText, suggestion };
}

function buildRequest(body) {
  if (body.mode === 'generate') {
    const brief = text(body.brief, 1000);
    const category = body.category === 'game' ? 'game' : body.category === 'studio' ? 'studio' : '';
    const ratioMap = { '9:16': '9:16', '1:1': '1:1', '16:9': '16:9', portrait: '9:16', square: '1:1', landscape: '16:9' };
    const aspectRatio = ratioMap[body.aspectRatio] || '';
    const sceneCount = Number(body.sceneCount);
    if (!brief || !category || !aspectRatio || !Number.isInteger(sceneCount) || sceneCount < 2 || sceneCount > 8) return null;

    return {
      schema: TEMPLATE_SCHEMA,
      formatName: 'edit_template',
      maxOutputTokens: 1800,
      instructions: [
        'Bạn là nhà thiết kế khuôn video edit cho Khuôn Video Studio. Luôn viết nội dung đầu ra bằng tiếng Việt, ngoại trừ kicker ngắn có thể dùng tiếng Anh.',
        'Tạo đúng số cảnh được yêu cầu. Mỗi cảnh có kicker, title ngắn dễ đọc trên video, caption súc tích và duration là số giây nguyên từ 2 đến 8.',
        'Không dùng lời bài hát có bản quyền. Không đưa hướng dẫn nguy hiểm hoặc nội dung xúc phạm.',
        'Category game bắt buộc dùng visual-lienquan và art-game. Category studio chỉ dùng visual-birthday/visual-travel/visual-memory cùng art-1/art-2/art-3.',
        'Tên khuôn, nhãn và mô tả phải ngắn, tự nhiên; tag phải nhắc đúng tỷ lệ khung hình.'
      ].join(' '),
      input: JSON.stringify({ brief, category, aspectRatio, sceneCount }),
      request: { brief, category, aspectRatio, sceneCount }
    };
  }

  if (body.mode === 'support') {
    if (!Array.isArray(body.messages) || body.messages.length < 1 || body.messages.length > 12) return null;
    const messages = body.messages.map((item) => {
      if (!['user', 'assistant'].includes(item?.role)) return null;
      const content = text(item.content, 700);
      return content ? { role: item.role, content } : null;
    });
    if (messages.some((item) => !item) || messages[messages.length - 1].role !== 'user') return null;
    const context = body.context && typeof body.context === 'object' ? {
      templateName: text(body.context.templateName, 70),
      category: body.context.category === 'game' ? 'game' : 'studio',
      format: ['portrait', 'square', 'landscape'].includes(body.context.format) ? body.context.format : '',
      scene: body.context.scene && typeof body.context.scene === 'object' ? {
        title: text(body.context.scene.title, 70),
        caption: text(body.context.scene.caption, 140),
        duration: Math.max(2, Math.min(8, Number(body.context.scene.duration) || 3))
      } : null
    } : null;
    return {
      schema: SUPPORT_SCHEMA,
      formatName: 'editing_support',
      maxOutputTokens: 700,
      instructions: [
        'Bạn là trợ lý dựng video của Khuôn Video Studio, trả lời bằng tiếng Việt, thân thiện và ngắn gọn.',
        'Hỗ trợ chọn nhịp dựng, kể chuyện, tiêu đề, caption, thời lượng cảnh và cách dùng phòng dựng.',
        'Chỉ trả lời trong phạm vi làm video/edit. Không giả vờ đã sửa dự án hoặc đã thực hiện thao tác.',
        'Nếu có thể cải thiện chữ cho cảnh đang chọn, điền suggestion với title và caption mới; nếu không cần sửa chữ, trả suggestion là null.',
        'Không xuất bản nội dung thay người dùng; chỉ đề xuất để họ xem và áp dụng.'
      ].join(' '),
      input: JSON.stringify({ context, messages }),
      request: { messages, context }
    };
  }
  return null;
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return reply(res, 405, { error: 'Chỉ hỗ trợ POST.' });
  }

  if (process.env.AI_FEATURES_ENABLED !== 'true') {
    return reply(res, 503, { error: 'Các tính năng AI đang tạm tắt.' });
  }

  const body = getRequestBody(req);
  if (!body || Buffer.byteLength(JSON.stringify(body), 'utf8') > 24000) {
    return reply(res, 413, { error: 'Yêu cầu quá lớn hoặc không hợp lệ.' });
  }
  if (body.supabaseUrl !== SUPABASE_ORIGIN || typeof body.publishableKey !== 'string' || !body.publishableKey.startsWith('sb_publishable_')) {
    return reply(res, 400, { error: 'Cấu hình Supabase không hợp lệ.' });
  }

  const token = getBearer(req);
  if (!token || token.length > 4096) return reply(res, 401, { error: 'Hãy đăng nhập để dùng AI.' });

  const request = buildRequest(body);
  if (!request) return reply(res, 400, { error: 'Thông tin gửi lên chưa hợp lệ.' });

  const openAiKey = process.env.OPENAI_API_KEY;
  if (!openAiKey) return reply(res, 503, { error: 'AI chưa được cấu hình. Chủ dự án cần thêm OPENAI_API_KEY trong Vercel.' });
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return reply(res, 503, { error: 'AI chưa được cấu hình để quản lý quota an toàn. Chủ dự án cần thêm SUPABASE_SERVICE_ROLE_KEY trong Vercel.' });
  }

  let reservationId = '';
  let shouldRefundQuota = false;
  const settleReservation = async (succeeded) => {
    let lastError;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const { response, data } = await settleDailyQuota(reservationId, succeeded);
        if (!response.ok || data !== true) throw new Error(`HTTP ${response.status}`);
        return;
      } catch (error) {
        lastError = error;
      }
    }
    throw lastError;
  };
  const failedAiResponse = async (status, message) => {
    let quotaNotice = '';
    try {
      await settleReservation(false);
    } catch (error) {
      console.error('AI quota refund failed:', error?.name || 'unknown');
      quotaNotice = ' Không xác nhận được việc hoàn lượt AI; quota có thể vẫn bị tính.';
    }
    shouldRefundQuota = false;
    return reply(res, status, { error: `${message}${quotaNotice}` });
  };

  try {
    const user = await authenticate(token, body.publishableKey);
    if (!user) return reply(res, 401, { error: 'Phiên đăng nhập hết hạn. Hãy đăng nhập lại.' });

    if (body.mode === 'generate' && !(await isAdmin(token, body.publishableKey))) {
      return reply(res, 403, { error: 'Chỉ quản trị viên mới được tạo khuôn bằng AI.' });
    }

    const quota = await reserveDailyQuota(token, body.publishableKey);
    if (!quota.response.ok) {
      const message = String(quota.data?.message || '');
      if (/Daily AI request limit reached/i.test(message)) {
        return reply(res, 429, { error: `Bạn đã dùng hết ${DAILY_LIMIT} lượt AI hôm nay.` });
      }
      console.error('AI quota check failed:', quota.response.status);
      return reply(res, 503, { error: 'Chưa bật giới hạn lượt AI. Hãy chạy supabase/ai-features.sql trong Supabase SQL Editor.' });
    }
    reservationId = typeof quota.data === 'string' ? quota.data : '';
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(reservationId)) {
      console.error('AI quota reservation returned an invalid identifier.');
      return reply(res, 503, { error: 'Không thể xác nhận lượt AI. Hãy chạy bản migration mới nhất trong supabase/ai-features.sql.' });
    }
    shouldRefundQuota = true;

    const response = await fetch(OPENAI_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${openAiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || DEFAULT_MODEL,
        store: false,
        instructions: request.instructions,
        input: request.input,
        max_output_tokens: request.maxOutputTokens,
        text: {
          format: {
            type: 'json_schema',
            name: request.formatName,
            strict: true,
            schema: request.schema
          }
        }
      }),
      signal: AbortSignal.timeout(25000)
    });
    const responseBody = await response.json().catch(() => null);
    if (!response.ok) {
      console.error('OpenAI Responses API failed:', response.status);
      return failedAiResponse(
        response.status === 429 ? 503 : 502,
        response.status === 429 ? 'AI đang quá tải hoặc đã chạm giới hạn API.' : 'AI chưa trả lời được. Hãy thử lại sau.'
      );
    }

    const rawOutput = outputText(responseBody);
    let parsed;
    try { parsed = JSON.parse(rawOutput); } catch { parsed = null; }
    if (!parsed) return failedAiResponse(502, 'AI trả về kết quả không đúng định dạng. Hãy thử lại.');

    let result;
    if (body.mode === 'generate') {
      const template = validTemplate(parsed, request.request);
      if (!template) return failedAiResponse(502, 'AI chưa tạo đủ cảnh theo yêu cầu. Hãy thử tạo lại.');
      result = { template };
    } else {
      const support = validSupport(parsed);
      if (!support) return failedAiResponse(502, 'AI trả về nội dung không hợp lệ. Hãy thử lại.');
      result = support;
    }

    shouldRefundQuota = false;
    try {
      await settleReservation(true);
    } catch (error) {
      console.error('AI quota success settlement failed:', error?.name || 'unknown');
    }
    return reply(res, 200, result);
  } catch (error) {
    console.error('AI endpoint error:', error?.name || 'unknown');
    let quotaNotice = '';
    if (reservationId && shouldRefundQuota) {
      try {
        await settleReservation(false);
      } catch (refundError) {
        console.error('AI quota refund failed:', refundError?.name || 'unknown');
        quotaNotice = ' Không xác nhận được việc hoàn lượt AI; quota có thể vẫn bị tính.';
      }
    }
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      return reply(res, 504, { error: `AI phản hồi quá lâu. Hãy thử lại.${quotaNotice}` });
    }
    return reply(res, 500, { error: `Đã có lỗi khi xử lý yêu cầu AI.${quotaNotice}` });
  }
};

module.exports.SUPABASE_ORIGIN = SUPABASE_ORIGIN;
