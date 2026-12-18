# Lenia – Vie artificielle émergente en temps réel

Ce projet est une implémentation web temps réel de **Lenia**, un système de vie artificielle continue. Il permet d’observer directement dans un navigateur l’apparition et l’évolution de structures dynamiques complexes, souvent qualifiées de *formes de vie informatiques*, bien qu’aucune d’entre elles ne soit explicitement programmée.

Le projet est accessible en ligne à l’adresse suivante :  
👉 https://lenia.518.fr/



## Lenia : un système de vie artificielle

Lenia est un système introduit par Bert Wang-Chak Chan en 2018, parfois décrit comme une généralisation continue du *Game of Life*. Contrairement aux automates cellulaires classiques, Lenia ne repose pas sur des règles discrètes du type « si telle condition est remplie, alors telle action a lieu ».  

Ici, l’espace est continu, les valeurs sont réelles, et l’évolution repose sur des équations mathématiques faisant intervenir des convolutions spatiales et des fonctions de croissance. Le système évolue de manière fluide dans le temps.

Dans ces conditions, des structures cohérentes apparaissent spontanément. Elles peuvent se stabiliser, se déplacer, osciller, se transformer ou disparaître. Leur comportement dépend uniquement de leur environnement et des interactions locales. Il n’existe ni modèle de créature, ni règle de déplacement, ni intelligence embarquée.

Les formes observées **ne sont pas programmées**. Elles émergent.

![Orbium](img/orbium_icon.png)

## Une vie qui n’est pas codée

Aucune forme visible à l’écran n’a été dessinée, décrite ou anticipée dans le code. Le programme ne contient aucune instruction définissant une “entité”, un “organisme” ou un “comportement”.

Tout ce qui est observé résulte exclusivement :
- des conditions initiales,
- des paramètres globaux du système,
- et des lois mathématiques locales appliquées uniformément.

Ce projet illustre ainsi un phénomène de **complexité émergente**, où des comportements riches et organisés apparaissent sans plan, sans objectif et sans représentation interne.



## Implémentation et choix techniques

Cette implémentation est **librement inspirée** du projet suivant :  
https://github.com/Wartets/Lenia-Simulation  

Le travail présenté ici s’en distingue toutefois par plusieurs choix forts.

Le navigateur exécute la simulation dans un Web Worker. La convolution périodique additionne les contributions des cellules non nulles aux trois noyaux du modèle d’origine. La grille de calcul reste en virgule flottante. WebGL 2 reconstruit un champ continu par interpolation cubique, avec un rendu Canvas 2D lissé si WebGL est indisponible. Le serveur distribue des fichiers statiques sur le port 8050.

Pour lancer la préversion, exécuter `node preview.js` puis ouvrir http://127.0.0.1:8176/. Les tests s’exécutent avec `node --test tests/field.test.js`. L’ancienne application Flask et son flux JPEG sont conservés dans [archive/original](archive/original).

La colonie et la rencontre utilisent des rotations d’une forme prélevée dans la grille d’origine, sur un milieu de 160 × 160. Le mode Original conserve la grille 350 × 350. Le mode Aléatoire utilise 144 × 144 pour limiter le coût du bruit dense. Le pas de temps reste à 0,1. La vitesse ajuste le nombre de générations affichées et le réglage σ multiplie les trois largeurs de croissance. Le sillage et la palette modifient seulement l’affichage.

## États initiaux et émergence

Quatre modes de fonctionnement sont proposés.

Le mode Original démarre à partir d’un **état initial préconfiguré**, permettant d’observer immédiatement une structure déjà formée. Ce choix a été fait afin d’éviter un temps d’attente parfois long avant l’émergence spontanée.

![Etat initial 1](lenia_save.png)

Le mode Aléatoire, accessible via la route `/random`, initialise le système avec du bruit aléatoire. Dans ce cas, il est possible d’observer l’émergence progressive de structures organisées à partir du chaos initial, lorsque les conditions le permettent.

<img src="img/random.png" alt="Etat initial 2" width="33%">

Le système évolue ensuite librement.


## Ce que montre ce projet

Ce projet ne cherche pas à simuler la biologie réelle, ni à reproduire un comportement intelligent. Il montre autre chose :  
qu’un ensemble de règles mathématiques simples, appliquées localement, peut suffire à produire des dynamiques riches, surprenantes et parfois troublantes.

Il s’agit d’un terrain d’exploration entre mathématiques, physique, informatique et philosophie, où la notion même de « vie » peut être questionnée.

![Evolution](img/evolution.png)

## Licence et usage

Projet expérimental et exploratoire, mis à disposition à des fins éducatives, artistiques et de recherche.  
Libre à chacun de l’étudier, le modifier et l’expérimenter.



## Références

- Bert Wang-Chak Chan — *Lenia: Biology of Artificial Life*
- https://chakazul.github.io/lenia.html
- https://github.com/Wartets/Lenia-Simulation
