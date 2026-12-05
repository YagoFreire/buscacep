# BuscaCEP

Aplicação web acadêmica para consultar endereços brasileiros a partir do CEP, utilizando HTML5, CSS3 e JavaScript puro. A API pública ViaCEP retorna os dados em JSON.

## Executar localmente

1. Abra a pasta no VS Code.
2. Use a extensão Live Server e clique em **Go Live** ou execute `python3 -m http.server 8000` no terminal da pasta.
3. Se usou Python, acesse `http://localhost:8000/`.

Não há dependências para instalar. É necessário acesso à internet para consultas novas. Favoritos e histórico permanecem armazenados localmente no navegador. A função de copiar utiliza a Clipboard API (HTTPS ou localhost).

## Funcionalidades

- Máscara e validação do CEP (oito números).
- Consulta assíncrona ao ViaCEP e exibição do endereço.
- Tratamento de CEP inexistente, falhas de conexão e tempo limite.
- Histórico de até oito consultas, sem duplicações, com opção de limpeza.
- Favoritos com inclusão, remoção e recuperação de endereços.
- Cópia de endereço para a área de transferência.
- Layout responsivo com CSS Grid, Flexbox e media queries.

## Arquivos

- `index.html`: estrutura semântica da interface.
- `css/style.css`: estilos e responsividade.
- `js/script.js`: eventos, validação, API e armazenamento local.

## Testes sugeridos

- `01001-000`: consulta válida (Praça da Sé, São Paulo).
- `123`: validação antes de enviar à API.
- `99999-999`: CEP inexistente.
- Salvar um favorito, recarregar a página e verificar a persistência.
- Copiar o endereço, limpar histórico e remover favorito.
- Simular tela de smartphone e verificar ausência de rolagem horizontal.

Documentação da API: https://viacep.com.br/
