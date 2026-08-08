# Tributa.ao — guia de publicação

O portal é **um único ficheiro**. Não tem dependências instaláveis, não precisa de servidor de aplicação, base de dados nem processo de construção. Basta colocar o `index.html` num alojamento estático.

---

## Opção 1 — Netlify (mais rápido, gratuito)

1. Abrir `app.netlify.com/drop`
2. Arrastar a pasta que contém o `index.html` para a janela
3. O site fica online em segundos, com HTTPS incluído
4. Em *Site settings → Domain management*, ligar o domínio próprio

## Opção 2 — Vercel

1. Abrir `vercel.com/new`
2. Arrastar a pasta ou ligar a um repositório Git
3. Não configurar comando de build — é um site estático
4. Publicar

## Opção 3 — GitHub Pages (bom se quiseres histórico de versões)

1. Criar um repositório e enviar o `index.html` para a raiz
2. Em *Settings → Pages*, escolher o ramo `main` e a pasta `/ (root)`
3. Fica disponível em `utilizador.github.io/repositorio`

## Opção 4 — Alojamento próprio (cPanel, VPS, servidor em Angola)

1. Enviar o `index.html` para a pasta pública — normalmente `public_html` ou `www`
2. Confirmar que o servidor tem certificado SSL activo
3. Sem mais configuração

---

## Domínio

O nome `tributa.ao` exigiria registo no domínio `.ao`, junto da entidade gestora angolana. Alternativas imediatas: um subdomínio de um domínio que já tenhas, ou um `.com`/`.co.ao` registado num registador comercial.

Depois de escolher o domínio final, actualizar no `index.html`:

```html
<link rel="canonical" href="./">
```

substituindo `./` pelo endereço completo, e acrescentar a imagem de partilha:

```html
<meta property="og:image" content="https://oteudominio/partilha.png">
<meta property="og:url" content="https://oteudominio/">
```

Recomendação para a imagem de partilha: 1200×630 px.

---

## O que verificar depois de publicar

- Abrir em telemóvel e confirmar que a barra de profundidade e a navegação funcionam
- Testar um simulador e confirmar que os valores se actualizam ao escrever
- Concluir um módulo, recarregar a página e confirmar que o progresso ficou guardado
- Imprimir uma ficha de imposto para PDF e confirmar a formatação
- Submeter o endereço ao Google Search Console para indexação

---

## Notas técnicas

**Tipografia.** As fontes vêm do Google Fonts. Se o alojamento for consultado sem ligação a essa origem, o portal usa automaticamente as fontes de recurso do sistema e mantém-se legível.

**Progresso do utilizador.** É guardado no navegador de cada pessoa (XP, nível, distintivos, módulos concluídos e nível de profundidade escolhido). Não há servidor nem recolha de dados — nada sai do dispositivo.

**Manutenção.** A legislação fiscal angolana é alterada quase todos os anos pela lei do Orçamento, normalmente publicada no final de Dezembro com efeitos a 1 de Janeiro. Depois de cada OGE, rever:

- a tabela do IRT e o limite de isenção
- as taxas do IAC e do Imposto Industrial
- os limiares de enquadramento em IVA
- a taxa mínima de direitos aduaneiros
- a Contribuição Especial sobre Operações Cambiais, que é renovada anualmente
- os benefícios sectoriais e as isenções de Imposto de Selo

O separador **Referência → Fontes e verificação** já contém a tabela dos valores que mudaram e continuam a circular errados. É o primeiro sítio a actualizar em cada revisão anual.
