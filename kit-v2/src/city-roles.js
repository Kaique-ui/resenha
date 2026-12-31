(function(root){
// Propostas próprias de adaptação. Não são papéis implementados pelo motor.
const data=`c|Cidadão|Discute e vota sem poderes.
c|Detetive|Consulta a facção de uma pessoa por noite.
c|Médico|Protege uma pessoa por noite, sem repetir alvo consecutivo.
c|Anjo|Uma vez por partida, impede uma eliminação noturna.
c|Guarda-costas|Assume um ataque dirigido ao protegido.
c|Bruxa|Uma cura e uma poção de eliminação por partida.
c|Caçador|Ao ser eliminado, escolhe uma última pessoa para eliminar.
c|Prefeito|Após revelar o papel, seu voto vale dois.
c|Médium|Uma vez por partida, consulta uma pista de um eliminado.
c|Oráculo|Recebe uma pista indireta sobre uma facção.
c|Vigia|Descobre se uma pessoa recebeu visitas à noite.
c|Rastreador|Descobre quem uma pessoa visitou.
c|Carcereiro|Bloqueia e protege um alvo por uma noite.
c|Ferreiro|Distribui uma armadura de uso único.
c|Padeiro|Uma vez, concede uma proteção contra bloqueio.
c|Mensageiro|Envia uma pista anônima, sem revelar identidade.
c|Sentinela|Detecta uma tentativa de ataque contra si.
c|Escudeiro|Recebe uma proteção inicial de uso único.
c|Bibliotecário|Uma vez, descobre se há um papel específico em jogo.
c|Juiz|Uma vez, convoca uma votação de desempate.
c|Gêmeos|Dois jogadores conhecem a identidade um do outro.
c|Veterano|Uma vez, repele visitas hostis.
c|Alquimista|Uma vez, remove um bloqueio ou marca.
c|Fotógrafo|Recebe uma pista sobre número de visitantes.
c|Guardião do Farol|Uma vez, impede bloqueios naquela noite.
c|Cartógrafo|Consulta se dois jogadores compartilham facção.
c|Arauto|Escolhe o primeiro orador da discussão seguinte.
c|Aprendiz|Herde um poder informativo limitado de um aliado eliminado.
c|Pescador|Uma vez, recebe uma pista indireta sobre um suspeito.
c|Mestre dos Sinos|Anuncia uma tentativa de ataque frustrada, sem nomes.
v|Assassino|Participa da escolha de uma vítima por noite.
v|Lobisomem|Participa do ataque coletivo da facção hostil.
v|Lobo Alfa|Uma vez, vence um empate interno no ataque.
v|Lobo Adormecido|Sem ação até ser ativado pela perda de um aliado.
v|Cúmplice|Conhece a facção hostil, mas não participa do ataque.
v|Falsificador|Uma vez, altera o resultado de uma investigação.
v|Silenciador|Bloqueia um poder por noite.
v|Ilusionista|Uma vez, faz duas pistas parecerem contraditórias.
v|Sabotador|Uma vez, cancela uma proteção comum.
v|Espião|Descobre se um alvo possui poder ativo.
v|Chantagista|Limita o tempo de fala de um alvo sem o impedir de votar.
v|Infiltrador|A primeira investigação o identifica como cidadão.
v|Sombra|Uma vez, oculta a autoria de uma visita.
v|Ladrão de Segredos|Uma vez, impede que uma pista seja recebida.
v|Corvo|Marca um jogador para uma acusação pública sem revelar facção.
n|Bobo da Corte|Vence individualmente se for eliminado por votação.
n|Sobrevivente|Vence individualmente se estiver vivo no fim.
n|Cupido|Vincula dois jogadores na primeira noite; regras de casal opcionais.
n|Amnésico|Uma vez, assume um papel elegível de um eliminado.
n|Vampiro|Facção independente; converte sob limites definidos.
n|Lobo Solitário|Busca ser o último sobrevivente; sem ataque extra por padrão.
n|Colecionador|Vence se completar três objetivos públicos predefinidos.
n|Apostador|Vence se prever corretamente o desfecho da partida.
n|Vingador|Vence se o alvo secreto for eliminado por votação.
n|Camaleão|Uma vez, escolhe uma facção elegível antes da primeira votação.
n|Fantasma|Após eliminação, pode deixar uma pista limitada.
n|Mercador|Uma vez, troca um recurso de uso único com outro papel.
n|Viajante|Vence se sobreviver a um número definido de ciclos.
n|Enigma|Vence se três pessoas distintas o acusarem incorretamente em condições definidas.
n|Cronista|Objetivo próprio de registrar três acontecimentos públicos.`;
const roles=data.split('\n').map((line,i)=>{const [f,name,power]=line.split('|');return {id:'role-'+(i+1),faction:({c:'Cidade',v:'Hostis',n:'Independentes'})[f],name,power,origin:i<15?'Adaptação de arquétipo':'Proposta de adaptação',status:'especificação; mediação humana'}});
if(typeof module!=='undefined')module.exports=roles;else root.CityRoles=roles;
})(globalThis);
