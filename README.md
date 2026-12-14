# Caderno — Gerenciador de Tarefas

Aplicação web desenvolvida com HTML, CSS e JavaScript puro para organização de tarefas diárias, controle de prazos e acompanhamento de progresso.

## Funcionalidades

- Cadastro, edição e exclusão de tarefas (CRUD completo).
- Organização por categorias personalizadas persistentes.
- Classificação por prioridade (alta, média e baixa) e data de entrega, com alerta visual para itens atrasados.
- Filtros combinados por período (*Para hoje*, *Próximas*, *Concluídas*), categoria, status e busca textual.
- Ordenação por data de criação, prazo ou prioridade.
- Persistência automática no navegador via `localStorage`.
- Interface responsiva adaptada para desktop e dispositivos móveis.

## Tecnologias utilizadas

- **HTML5** semântico e acessível (`aria-live`, `role="dialog"`, rótulos associados).
- **CSS3** com variáveis customizadas, Flexbox e CSS Grid.
- **JavaScript (ES6+)** para manipulação de DOM, gerenciamento de estado e persistência com Web Storage API.

## Como executar localmente

1. Clone este repositório:
   ```bash
   git clone https://isabella-c-monteiro.github.io/Caderno-/?utm_source=chatgpt.com
   ```
2. Abra a pasta no VS Code e inicie o `index.html` no navegador (ou utilize a extensão **Live Server**).

## Decisões técnicas

- **Sem frameworks externos:** o foco do projeto foi praticar fundamentos de JavaScript, manipulação do DOM e eventos sem depender de bibliotecas.
- **Persistência local:** tarefas e categorias são armazenadas separadamente no `localStorage`.
- **Validação dos dados salvos:** os dados recuperados do navegador são verificados antes de serem usados pela interface.
- **Inserção segura de texto:** títulos e descrições digitados são exibidos com `textContent`, evitando que sejam interpretados como HTML.
- **Datas locais:** a data atual é calculada considerando o fuso horário do dispositivo.
- **Acessibilidade do formulário:** o modal devolve o foco ao elemento que o abriu e mantém a navegação por teclado dentro da janela enquanto ela estiver aberta.

## Testes manuais recomendados

Antes de publicar, confira estes cenários:

1. Criar uma tarefa com título, categoria, prioridade e prazo.
2. Editar a tarefa e verificar se as alterações permanecem após atualizar a página.
3. Marcar a tarefa como concluída e depois como pendente.
4. Excluir uma tarefa e confirmar a ação.
5. Criar uma categoria personalizada e atualizar a página para conferir se ela continua disponível.
6. Combinar pesquisa, categoria, período e status.
7. Acessar “Concluídas” no menu lateral e depois selecionar “Pendentes” ou “Todas”.
8. Abrir o modal, navegar com `Tab` e `Shift + Tab`, fechar com `Esc` e conferir se o foco retorna ao botão que abriu o modal.
9. Redimensionar a janela para conferir o layout em telas menores.

Os testes acima são uma lista de verificação para execução no navegador; não representam uma suíte automatizada.

## Próximos passos

- [ ] Exportação e importação das tarefas em formato JSON.
- [ ] Opção de desfazer exclusão recente.
- [ ] Integração futura com API REST e banco de dados.
