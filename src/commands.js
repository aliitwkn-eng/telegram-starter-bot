import { InlineKeyboard } from "grammy";

const API = "https://www.thesportsdb.com/api/v1/json/3";

function today() {
  return new Date().toISOString().slice(0, 10);
}

function predict(home, away) {
  let h = 0;
  const s = home + away + today();
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 997;
  const homeWin = 30 + (h % 35);
  const draw = 20 + (h % 12);
  const awayWin = 100 - homeWin - draw;
  const scoreHome = h % 4;
  const scoreAway = (h >> 3) % 3;
  return { homeWin, draw, awayWin, scoreHome, scoreAway };
}

async function getMatches() {
  const res = await fetch(`${API}/eventsday.php?d=${today()}&s=Soccer`);
  const data = await res.json();
  return (data.events || []).slice(0, 15);
}

export function registerCommands(bot) {
  bot.command("start", (ctx) =>
    ctx.reply(
      `هلا ${ctx.from?.first_name || ""} 👋\nأنا بوت توقعات المباريات ⚽\nاضغط الزر حتى تشوف مباريات اليوم وتوقعاتها:`,
      {
        reply_markup: new InlineKeyboard().text("⚽ مباريات اليوم", "today"),
      }
    )
  );

  bot.command("today", async (ctx) => {
    await showMatches(ctx);
  });

  bot.callbackQuery("today", async (ctx) => {
    await ctx.answerCallbackQuery();
    await showMatches(ctx);
  });

  bot.callbackQuery(/^match:(.+)$/, async (ctx) => {
    await ctx.answerCallbackQuery();
    const id = ctx.match[1];
    const matches = await getMatches();
    const m = matches.find((x) => x.idEvent === id);
    if (!m) return ctx.reply("ما لكيت المباراة، جرب /today من جديد.");
    const p = predict(m.strHomeTeam, m.strAwayTeam);
    const best =
      p.homeWin >= p.awayWin && p.homeWin >= p.draw
        ? `فوز ${m.strHomeTeam}`
        : p.awayWin >= p.draw
        ? `فوز ${m.strAwayTeam}`
        : "تعادل";
    await ctx.reply(
      `⚽ ${m.strHomeTeam} × ${m.strAwayTeam}\n🏆 ${m.strLeague}\n🕐 ${m.strTime || ""}\n\n📊 التوقع:\n🏠 فوز ${m.strHomeTeam}: ${p.homeWin}%\n🤝 تعادل: ${p.draw}%\n✈️ فوز ${m.strAwayTeam}: ${p.awayWin}%\n\n🎯 النتيجة المتوقعة: ${p.scoreHome} - ${p.scoreAway}\n✅ الأقرب: ${best}`
    );
  });

  async function showMatches(ctx) {
    try {
      const matches = await getMatches();
      if (!matches.length) return ctx.reply("ماكو مباريات اليوم بالبيانات.");
      const kb = new InlineKeyboard();
      for (const m of matches) {
        kb.text(`${m.strHomeTeam} × ${m.strAwayTeam}`, `match:${m.idEvent}`).row();
      }
      await ctx.reply("⚽ مباريات اليوم، اضغط أي مباراة حتى تشوف توقعها:", {
        reply_markup: kb,
      });
    } catch (e) {
      await ctx.reply("صار خطأ بجلب المباريات، جرب بعد شوية.");
    }
  }
}
