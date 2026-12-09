SELECT
    news_id,
    title,
    source_url,
    ai_summaries ->> 'SI' AS summary_sinhala,
    ai_summaries ->> 'TA' AS summary_tamil,
    ai_summaries ->> 'EN' AS summary_english,
    ai_summaries ->> 'poster_url' AS poster_url,
    published_date
FROM gov_agri_news
ORDER BY published_date DESC;
