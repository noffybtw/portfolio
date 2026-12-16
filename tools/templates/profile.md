{% autoescape false %}
# {{ name }} · {{ role }}

{{ t(C.identity.focus, 'en') }}. {{ t(C.identity.status, 'en') }}. {{ t(C.identity.based, 'en') }}.

{{ t(C.identity.summary, 'en') }}

- Site: {{ base }}/ (Czech: {{ base }}/cs/)
- Email: {{ C.identity.email }}
- Telegram: {{ C.identity.links.telegram }}
- LinkedIn: {{ C.identity.links.linkedin }}
- GitHub: {{ C.identity.links.github }}
- Languages: {{ t(C.identity.languages, 'en') }}
- Education: {{ t(C.identity.education, 'en')|replace(', Kyiv', '') }}

## {{ ui('stats_title', 'en') }}

{% for s in stats %}
- {{ s.value }}: {{ s.label }} ({{ s.source }})
{% endfor %}

## {{ ui('work_title', 'en') }}

{% for p in projects %}
### {{ p.name }} · {{ p.kind }}

{{ p.meta }}. {{ p.one_line }}
{% if p.built %}

{{ p.built }}
{% endif %}
{% if p.checks %}

{{ ui('sec_checks', 'en') }}: {% for c in p.checks %}{{ c.title }}: {{ c.text }}{% if not loop.last %} {% endif %}{% endfor %}

{% endif %}
{% if p.results %}
{{ ui('sec_results', 'en') }}: {% for r in p.results %}{{ r.value }} {{ r.label }}{% if not loop.last %}; {% endif %}{% endfor %}.
{% endif %}
Case study: {{ base }}{{ p.url }}
{% for l in p.links %}
- {{ l.label }}: {{ l.url }}
{% endfor %}

{% endfor %}
## {{ t(C.testing.title, 'en') }}

{% for x in C.testing['items'] %}
- {{ t(x.title, 'en') }}: {{ t(x.text, 'en') }}
{% endfor %}

## {{ ui('how_title', 'en') }}

{% for r in C.how_i_work %}
- {{ t(r.title, 'en') }}: {{ t(r.text, 'en') }}
{% endfor %}

## {{ ui('experience_title', 'en') }}

{% for x in C.experience %}
- {{ t(x.when, 'en') }} · {{ t(x.what, 'en') }} · {{ t(x.where, 'en') }}
{% endfor %}

## {{ ui('skills_title', 'en') }}

{% for g in C.skills %}
- {{ t(g.group, 'en') }}: {{ g['items']|join(', ') }}
{% endfor %}

## {{ ui('certs_title', 'en') }} ({{ t(C.certs.issuer, 'en') }})

{% for c in C.certs['items'] %}
- {{ c.name }}: {{ c.url }}
{% endfor %}
{% endautoescape %}
