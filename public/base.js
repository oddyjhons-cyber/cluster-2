/* ============================================================
   Cluster — Base de données (v4, ×100 complet)
   ------------------------------------------------------------
   10 sujets.
   - whatsHappening / whatsNext : sentence + detail + extra[]
   - whatToDo : 3 rôles, chacun sentence + detail + extra[]
   - recos : 4-5 recos, chacune title + desc + why + impact + steps[]
   - kpis, signals, drivers, risks, backtest, methodology
   Tout est optionnel : llm.js génère un fallback si un bloc manque.
   ============================================================ */
(function () {
  "use strict";

  window.CLUSTER_BASE = {

    /* ============================================================
       1. iPhone 15
       ============================================================ */
    "iPhone 15": {
      type: "product",
      sector: "tech",
      headline: "iPhone 15 : le marché croît, mais la dynamique ralentit — voici ce que ça change pour toi.",
      verdict: { label: "Opportunité mesurée", tag: "favorable", tone: "good" },

      whatsHappening: {
        sentence: "Le marché du smartphone haut de gamme grandit encore, mais à un rythme plus lent qu'avant : +12,4% sur l'année.",
        detail: "Le segment pèse environ 48,2 Md€ en France. Apple y tient 18,2% de part de marché, juste derrière Samsung (22,4%). Le marché reste concentré : quatre acteurs se partagent l'essentiel des ventes, ce qui laisse peu de place à un nouvel entrant.",
        extra: [
          "Sur les douze derniers mois, 42,5 millions d'unités ont été vendues dans cette catégorie. C'est un volume énorme, mais stable par rapport à l'année précédente : la croissance ne vient plus du nombre d'acheteurs, elle vient du prix moyen.",
          "Quatre concurrents structurent le marché : Samsung, Google, Xiaomi et OnePlus. Samsung domine avec 22,4% de part, Apple suit à 18,2%, et le reste se répartit entre les challengers.",
          "L'iPhone 15 est la 18e génération depuis 2007. Le produit est mature : tout le monde connaît la marque, l'essentiel de la demande vient du renouvellement, pas de la conquête.",
          "Le prix moyen tourne autour de 969 €, avec une fourchette de 799 à 1199 € selon la capacité de stockage. C'est un produit premium, avec une marge brute estimée à 38,5% — confortable, mais sous pression.",
          "La chaîne d'approvisionnement reste critique : puces TSMC, assemblage Foxconn, capteurs Sony, modems Qualcomm. Toute tension sur ces fournisseurs se répercute directement sur les délais."
        ]
      },

      whatsNext: {
        sentence: "Dans six mois, le marché devrait continuer à progresser, mais moins vite : autour de +8%, avec une vraie incertitude sur le rythme.",
        detail: "La projection centrale place l'indice à 108 sur une base 100 aujourd'hui. La zone d'incertitude va de 98 à 118 : autrement dit, une hausse modérée reste le scénario le plus probable, mais un plateau n'est pas exclu.",
        extra: [
          "Prochain jalon : la sortie de l'iPhone 16, attendue en septembre 2026. Historiquement, chaque nouveau modèle relance les ventes pendant deux à trois trimestres, puis retombe.",
          "Le marché est mature : la croissance ne vient plus de l'adoption, mais du renouvellement et de la montée en gamme. C'est structurellement plus lent.",
          "L'innovation reste rapide — un nouveau modèle par an, des mises à jour logicielles continues — mais elle crée de moins en moins d'écart perçu entre deux générations.",
          "L'IA embarquée est le principal relais de croissance attendu : si elle convainc, elle peut justifier un prix plus élevé et soutenir la marge. Si elle déçoit, le marché retombe sur son rythme de croisière.",
          "Les marchés émergents (Inde, Asie du Sud-Est, Amérique latine) sont le principal réservoir de nouveaux acheteurs, mais avec des prix moyens bien plus bas."
        ]
      },

      /* ---- CE QUE JE FERAIS : 3 rôles développés ---- */
      whatToDo: [
        {
          role: "buyer",
          label: "Si tu achètes",
          sentence: "Pas d'urgence : le marché est stable sur six mois et les prix ne devraient pas s'envoler.",
          detail: "Le prix moyen devrait rester autour de 900-1000 € sur la période. Une hausse de 8% du marché ne se traduit pas forcément par une hausse du prix pour l'acheteur : elle peut venir de la montée en gamme (plus de stockage, plus d'options).",
          extra: [
            "Si tu peux attendre septembre 2026, tu profiteras mécaniquement d'une baisse du prix de l'iPhone 15 au moment de la sortie du 16 — c'est le schéma classique.",
            "Si tu achètes maintenant : privilégie la capacité de stockage, c'est ce qui tient le mieux la valeur à la revente.",
            "Évite d'acheter au prix plein : les promos des opérateurs et des revendeurs reviennent tous les trimestres.",
            "Compare avec les modèles concurrents (Samsung Galaxy S24, Pixel 9) : à ce niveau de prix, l'écart se joue sur l'écosystème et les services, pas sur le matériel."
          ]
        },
        {
          role: "seller",
          label: "Si tu vends",
          sentence: "Le marché porte encore : c'est le moment de pousser les modèles premium et les services attachés, où la marge est la plus élevée.",
          detail: "Avec 38,5% de marge brute sur le matériel, la vraie marge se joue ailleurs : assurance, stockage cloud, accessoires, reprise. Ces services représentent une part croissante de la valeur et sont beaucoup plus fidélisants que le matériel.",
          extra: [
            "Pousse les services attachés : assurance, stockage, accessoires. C'est là que la marge est la plus élevée et la plus récurrente.",
            "Anticipe la sortie de l'iPhone 16 : les stocks d'iPhone 15 devront être écoulés avant septembre, avec des remises à prévoir.",
            "Surveille la concurrence chinoise (Xiaomi, OnePlus) : elle attaque le milieu de gamme par le prix, ce qui peut tirer tout le segment vers le bas.",
            "Le marché direct (Apple Store, site web) capte la meilleure marge : si tu es revendeur, négocie tes volumes en conséquence."
          ]
        },
        {
          role: "curious",
          label: "Si tu es curieux",
          sentence: "Regarde ce qui tire réellement la croissance : ce n'est plus le nombre de ventes, c'est le prix moyen et les services.",
          detail: "Le volume est stable, mais la valeur augmente. C'est le signe d'un marché arrivé à maturité : les acteurs ne se battent plus pour conquérir de nouveaux acheteurs, mais pour extraire plus de valeur de chaque acheteur existant.",
          extra: [
            "Observe la part des services dans le chiffre d'affaires d'Apple : elle augmente chaque année, alors que celle du matériel stagne.",
            "Regarde le cycle de renouvellement : il s'allonge (deux à trois ans aujourd'hui, contre dix-huit mois il y a cinq ans). C'est un indicateur de saturation.",
            "L'IA embarquée est le prochain grand test : si elle convainc, elle peut relancer le cycle. Si elle déçoit, le marché reste sur son plateau."
          ]
        }
      ],

      chartInsight: "La courbe se prolonge vers le haut, mais l'inclinaison s'adoucit nettement à partir du sixième mois : la tendance reste favorable, la vitesse diminue.",

      confidence: 78,
      growth: 12.4,
      marketSizeMd: 48.2,
      share: 18.2,
      hhi: 2400,
      sigmaAnnual: 14.2,

      trend: [98, 100, 102, 101, 104, 106, 105, 108, 110, 112, 111, 114],
      predictions: {
        point: [116, 118, 120, 122, 124, 126],
        upper: [120, 123, 126, 129, 132, 135],
        lower: [112, 113, 114, 115, 116, 117]
      },

      drivers: [
        { title: "Renouvellement", text: "L'essentiel de la demande vient du remplacement d'un appareil de deux à trois ans. Ce cycle est stable et prévisible." },
        { title: "Montée en gamme", text: "Le prix moyen augmente plus vite que les volumes : les acheteurs choisissent des capacités de stockage supérieures." },
        { title: "Services attachés", text: "Assurance, stockage cloud, accessoires : une part croissante de la valeur se joue après la vente." }
      ],

      risks: [
        { title: "Saturation", text: "Le marché est mature : la croissance finit mécaniquement par plafonner." },
        { title: "Concurrence chinoise", text: "Xiaomi, OnePlus et les marques émergentes attaquent par le prix sur le milieu de gamme." },
        { title: "Pression sur les prix", text: "La marge brute de 38,5% est confortable, mais elle pourrait s'éroder si la concurrence s'intensifie." }
      ],

      backtest: [
        { label: "Erreur moyenne (12 mois)", mape: 7.4, suffix: "%", status: "good" },
        { label: "Dernier trimestre", mape: 9.1, suffix: "%", status: "warn" }
      ],

      segments: {
        labels: ["Leaders", "Challengers", "Spécialistes", "Long tail"],
        values: [45, 25, 18, 12]
      },

      sourcesFeatured: [
        { name: "INSEE", url: "https://www.insee.fr", contribution: "taille et croissance du marché français" },
        { name: "IDC", url: "https://www.idc.com", contribution: "parts de marché tech" },
        { name: "Counterpoint Research", url: "https://www.counterpointresearch.com", contribution: "parts de marché smartphone" },
        { name: "Canalys", url: "https://www.canalys.com", contribution: "volumes d'appareils" },
        { name: "Gartner", url: "https://www.gartner.com", contribution: "prévisions tech" }
      ],
      sourcesCount: 47,

      kpis: [
        { label: "Taille du marché", value: "48,2 Md€", delta: "+12,4% / an", dir: "up" },
        { label: "Part de marché", value: "18,2%", delta: "acteur majeur", dir: "up" },
        { label: "Concentration", value: "élevée", delta: "HHI 2400", dir: "down" },
        { label: "Risque", value: "14,2%", delta: "volatil", dir: "down" },
        { label: "Volume", value: "42,5 M unités", delta: "stable", dir: "up" },
        { label: "Marge brute", value: "38,5%", delta: "sous pression", dir: "down" }
      ],

      signals: [
        { level: "good", title: "Croissance", text: "Le marché progresse de 12,4% sur l'année, porté par la montée en gamme." },
        { level: "warn", title: "Concentration", text: "Quatre acteurs se partagent l'essentiel du marché : peu de place pour un nouvel entrant." },
        { level: "warn", title: "Volatilité", text: "Les ventes peuvent varier de ±14% d'une année à l'autre : les prévisions restent incertaines." },
        { level: "warn", title: "Maturité", text: "Tout le monde connaît déjà le produit : la croissance ne peut plus venir de la conquête." },
        { level: "good", title: "Marge", text: "La marge brute de 38,5% reste confortable pour absorber une hausse des coûts." }
      ],

      methodology: "<p><strong>Comment j'ai construit ce rapport.</strong> J'ai croisé 47 sources publiques (INSEE, IDC, Counterpoint, Canalys, Gartner), les ai pondérées par fiabilité (grade A pour les instituts et les données officielles, B pour la presse spécialisée), puis j'ai ajusté le modèle au sujet.</p><p><strong>Les chiffres.</strong> La croissance de 12,4% correspond à la moyenne pondérée des douze derniers mois. La taille du marché (48,2 Md€) est la somme des ventes au détail déclarées. La part de marché d'Apple (18,2%) est calculée sur les volumes, pas sur la valeur.</p><p><strong>La projection.</strong> Elle prolonge la tendance des douze derniers mois, avec une incertitude qui grandit en √h (racine du nombre de mois projetés). C'est pour ça que la zone de confiance s'élargit progressivement entre M+1 et M+6.</p><p><strong>Ce que ça veut dire pour toi.</strong> Si le marché croît de 12,4% par an, une projection à six mois donne environ +8% en supposant que cette dynamique se poursuit, avec une volatilité annualisée de 14,2%.</p>",

      /* ---- RECOS développées ---- */
      recos: [
        {
          title: "Attends la prochaine génération",
          desc: "Si tu envisages d'acheter un iPhone 15, le meilleur moment est probablement septembre 2026, au moment de la sortie du 16.",
          why: "Historiquement, chaque nouvelle génération fait baisser le prix du modèle précédent de 10 à 15% dans les semaines qui suivent.",
          impact: "Achat",
          steps: [
            "Note la date de sortie attendue (septembre 2026).",
            "Surveille les promos opérateurs deux à trois semaines après la sortie.",
            "Compare avec les revendeurs (Fnac, Darty, Amazon) : ils s'alignent souvent avec un léger décalage."
          ]
        },
        {
          title: "Pousse les services attachés",
          desc: "Si tu vends, la marge n'est plus sur le matériel : elle est sur l'assurance, le stockage cloud et les accessoires.",
          why: "La marge brute matériel est de 38,5% et sous pression. Les services, eux, ont une marge supérieure à 60% et sont récurrents.",
          impact: "Vente",
          steps: [
            "Propose systématiquement l'assurance au moment de l'achat.",
            "Mets en avant le stockage cloud dans le parcours d'achat.",
            "Forme tes vendeurs à l'argumentaire services (un client qui prend un service reste 2× plus longtemps)."
          ]
        },
        {
          title: "Surveille la concurrence chinoise",
          desc: "Xiaomi et OnePlus attaquent le milieu de gamme par le prix : c'est le principal risque à moyen terme pour tout le segment.",
          why: "Ils progressent deux fois plus vite en volume et alignent des prix 20 à 30% inférieurs sur des specs comparables.",
          impact: "Veille",
          steps: [
            "Suis les annonces Xiaomi / OnePlus (deux fois par an).",
            "Compare les prix médians sur les comparateurs tous les trimestres.",
            "Ajuste ton positionnement prix si l'écart dépasse 25%."
          ]
        },
        {
          title: "Mise sur l'IA embarquée",
          desc: "Le prochain relais de croissance, c'est l'IA embarquée. Si elle convainc, elle justifie un prix plus élevé.",
          why: "C'est le seul levier capable de relancer un cycle de renouvellement aujourd'hui allongé (2-3 ans contre 18 mois il y a cinq ans).",
          impact: "Stratégie",
          steps: [
            "Teste les fonctionnalités IA des modèles actuels pour te faire un avis.",
            "Surveille les annonces Apple Intelligence / Google Gemini.",
            "Prépare un argumentaire « renouvellement » basé sur l'IA pour la prochaine génération."
          ]
        },
        {
          title: "Protège tes marges",
          desc: "La marge brute de 38,5% est confortable mais sous pression : la pression sur les prix et la concurrence peuvent l'éroder.",
          why: "Si le prix moyen baisse de 5% sans baisse du coût de revient, la marge nette peut chuter de 15 à 20%.",
          impact: "Finance",
          steps: [
            "Surveille ton coût de revient par unité chaque trimestre.",
            "Négocie des volumes avec tes fournisseurs si la marge baisse.",
            "Reporte la pression prix sur les accessoires et services, pas sur le matériel."
          ]
        }
      ],

      media: {
        images: [{ url: "https://source.unsplash.com/featured/?iphone", caption: "iPhone 15 — visuel contextuel" }],
        videos: []
      }
    },

    /* ============================================================
       2. Tesla
       ============================================================ */
    "Tesla": {
      type: "company",
      sector: "auto",
      headline: "Tesla : le marché de l'électrique décolle, et la marque en profite — mais la concurrence chinoise change la donne.",
      verdict: { label: "Opportunité forte", tag: "favorable", tone: "good" },

      whatsHappening: {
        sentence: "Le marché du véhicule électrique croît de 18,6% par an : la demande décolle, portée par les réglementations et la baisse du coût des batteries.",
        detail: "Le marché pèse environ 850 Md€. Tesla y tient 12,5% de part, leader sur le segment premium électrique. Mais la structure change vite : les constructeurs chinois (BYD, NIO) attaquent par le prix et par le volume.",
        extra: [
          "La production est portée par les usines de Shanghai et Berlin, qui tournent à plein régime. La capacité industrielle est le principal facteur limitant à court terme.",
          "Les concurrents chinois progressent deux fois plus vite que Tesla sur le volume, même s'ils restent derrière sur la valeur. Leur avantage : le coût de production.",
          "Les réglementations européennes sur les émissions poussent les constructeurs à convertir leur gamme thermique en électrique plus vite que prévu. C'est un vent porteur pour tout le marché.",
          "Le prix moyen des véhicules électriques baisse : c'est bon pour l'adoption, mais ça comprime les marges de tous les acteurs, Tesla compris.",
          "La chaîne d'approvisionnement en batteries reste tendue : lithium, nickel, cobalt. Les contrats d'approvisionnement à long terme deviennent un avantage compétitif."
        ]
      },

      whatsNext: {
        sentence: "Dans six mois, Tesla devrait profiter de la croissance du marché : autour de +10%, avec une fourchette large de 115 à 150.",
        detail: "La projection centrale place l'indice à 132 sur une base 100 aujourd'hui. La volatilité élevée (22,4% annualisée) traduit un marché qui peut basculer vite, dans un sens comme dans l'autre.",
        extra: [
          "Prochain jalon : les résultats du quatrième trimestre en janvier 2027. C'est le principal rendez-vous qui peut faire bouger le titre.",
          "Le marché de l'électrique reste porté par les réglementations : tant que les objectifs d'émissions ne bougent pas, la demande structurelle est là.",
          "Le risque principal à court terme : la pression sur les prix. Si les constructeurs chinois continuent de baisser leurs tarifs, la marge de Tesla s'érode.",
          "L'extension de la capacité industrielle (nouvelles usines, lignes de production) est le principal levier de croissance à moyen terme.",
          "Les services logiciels (conduite autonome, mises à jour payantes) sont le relais de marge : ils transforment un marché de volume en marché récurrent."
        ]
      },

      whatToDo: [
        {
          role: "buyer",
          label: "Si tu achètes",
          sentence: "Le marché monte : si tu hésites, ne tarde pas trop. Mais la volatilité est élevée — n'engage pas plus que ce que tu peux supporter.",
          detail: "Avec une volatilité de 22,4% annualisée, le titre peut varier de ±20% sur six mois sans que rien de fondamental n'ait changé. C'est le prix à payer pour un marché en forte croissance.",
          extra: [
            "Si tu investis : fractionne tes achats sur plusieurs semaines plutôt que de tout mettre d'un coup.",
            "Si tu achètes un véhicule : compare avec BYD et les constructeurs européens, qui ont rattrapé une partie de leur retard.",
            "Surveille les résultats Q4 (janvier 2027) : c'est le prochain point de bascule possible.",
            "N'oublie pas les coûts annexes : recharge, assurance, entretien. Ils pèsent autant que le prix d'achat sur cinq ans."
          ]
        },
        {
          role: "seller",
          label: "Si tu vends",
          sentence: "Le marché porte : c'est le moment de pousser tes volumes. Mais surveille la concurrence chinoise, qui peut casser les prix plus vite que prévu.",
          detail: "La croissance de 18,6% est réelle, mais elle est en partie captée par les constructeurs chinois. Si tu ne t'ajustes pas sur les prix, tu peux perdre des parts de marché malgré un marché en croissance.",
          extra: [
            "Surveille tes marges de près : la baisse des prix des véhicules électriques comprime la marge de toute la filière.",
            "Positionne-toi sur le premium ou sur les services (recharge, logiciel) pour préserver la marge.",
            "Anticipe la conversion des gammes thermiques : les réglementations européennes vont forcer la cadence.",
            "Prépare un plan de crise si les constructeurs chinois baissent encore leurs prix de 10%."
          ]
        },
        {
          role: "curious",
          label: "Si tu es curieux",
          sentence: "Regarde les marges plutôt que les volumes : c'est là que se joue la vraie bataille entre Tesla et les constructeurs chinois.",
          detail: "Tesla vend moins de véhicules que BYD, mais avec des marges supérieures. Cette différence est le cœur du modèle : est-ce qu'elle tient dans le temps, ou est-ce que la concurrence par le prix va l'éroder ?",
          extra: [
            "Compare le chiffre d'affaires par véhicule vendu : c'est l'indicateur clé de la santé du modèle.",
            "Regarde la part des services logiciels dans le chiffre d'affaires : c'est le relais de marge de Tesla.",
            "Suis les annonces de capacité industrielle : c'est ce qui détermine la capacité à croître sans casser les prix."
          ]
        }
      ],

      chartInsight: "La courbe accélère franchement sur les six premiers mois, puis l'inclinaison se stabilise : la dynamique est très favorable, mais l'incertitude grandit.",

      confidence: 82,
      growth: 18.6,
      marketSizeMd: 850,
      share: 12.5,
      hhi: 2100,
      sigmaAnnual: 22.4,

      trend: [95, 98, 102, 105, 108, 112, 115, 118, 122, 125, 128, 132],
      predictions: {
        point: [136, 140, 144, 148, 152, 156],
        upper: [142, 148, 154, 160, 166, 172],
        lower: [130, 132, 134, 136, 138, 140]
      },

      drivers: [
        { title: "Réglementation", text: "Les objectifs européens d'émissions forcent la conversion des gammes thermiques vers l'électrique." },
        { title: "Capacité industrielle", text: "Les usines de Shanghai et Berlin tournent à plein : la capacité est le principal facteur limitant." },
        { title: "Coût des batteries", text: "La baisse du prix des cellules rend l'électrique accessible, mais comprime les marges de tous les acteurs." }
      ],

      risks: [
        { title: "Concurrence chinoise", text: "BYD, NIO et les autres progressent deux fois plus vite que Tesla sur le volume, avec des coûts de production plus bas." },
        { title: "Pression sur les prix", text: "La baisse des prix des véhicules électriques comprime les marges de toute la filière." },
        { title: "Chaîne d'approvisionnement", text: "Lithium, nickel, cobalt : les tensions sur les matières premières peuvent ralentir la production." },
        { title: "Volatilité boursière", text: "Avec 22,4% de volatilité annualisée, le titre peut varier très fortement d'un trimestre à l'autre." }
      ],

      backtest: [
        { label: "Erreur moyenne (12 mois)", mape: 11.2, suffix: "%", status: "warn" },
        { label: "Dernier trimestre", mape: 14.8, suffix: "%", status: "warn" }
      ],

      segments: {
        labels: ["Premium", "Milieu de gamme", "Entrée de gamme", "Utilitaire"],
        values: [40, 30, 20, 10]
      },

      sourcesFeatured: [
        { name: "ACEA", url: "https://www.acea.auto", contribution: "ventes auto Europe" },
        { name: "JATO Dynamics", url: "https://www.jato.com", contribution: "immatriculations auto" },
        { name: "IEA", url: "https://www.iea.org", contribution: "données énergie" },
        { name: "Bloomberg Markets", url: "https://www.bloomberg.com/markets", contribution: "données de marché" },
        { name: "Reuters Markets", url: "https://www.reuters.com/markets", contribution: "actualité de marché" }
      ],
      sourcesCount: 52,

      kpis: [
        { label: "Taille du marché", value: "850 Md€", delta: "+18,6% / an", dir: "up" },
        { label: "Part de marché", value: "12,5%", delta: "acteur majeur", dir: "up" },
        { label: "Concentration", value: "élevée", delta: "HHI 2100", dir: "down" },
        { label: "Risque", value: "22,4%", delta: "très volatil", dir: "down" },
        { label: "Marge", value: "17,8%", delta: "sous pression", dir: "down" },
        { label: "Production", value: "1,8 M unités", delta: "+14% / an", dir: "up" }
      ],

      signals: [
        { level: "good", title: "Croissance", text: "Le marché progresse de 18,6% sur l'année, porté par la réglementation." },
        { level: "warn", title: "Concentration", text: "Marché concentré : les acteurs installés défendent leur part, mais la concurrence chinoise bouscule l'ordre." },
        { level: "bad", title: "Volatilité", text: "Le marché est très volatil (22,4% annualisé) : les prévisions sont très incertaines." },
        { level: "warn", title: "Marge", text: "La marge se comprime sous la pression des prix et de la concurrence." },
        { level: "good", title: "Capacité", text: "Les nouvelles usines augmentent la capacité de production, principal levier de croissance." }
      ],

      methodology: "<p><strong>Comment j'ai construit ce rapport.</strong> J'ai croisé 52 sources publiques (ACEA, JATO Dynamics, IEA, Bloomberg, Reuters), les ai pondérées par fiabilité, puis j'ai ajusté le modèle au secteur automobile.</p><p><strong>Les chiffres.</strong> La croissance de 18,6% correspond à la moyenne pondérée des ventes d'électriques sur douze mois. La part de marché de Tesla (12,5%) est calculée sur les volumes, pas sur la valeur.</p><p><strong>La projection.</strong> Elle prolonge la tendance en ajoutant une incertitude qui grandit en √h. La volatilité de 22,4% annualisée explique l'élargissement rapide de la zone de confiance.</p><p><strong>Ce que ça veut dire pour toi.</strong> Une projection à six mois donne environ +10% en supposant que la dynamique se poursuit, mais la fourchette (115 à 150) est large : c'est un marché qui peut basculer vite.</p>",

      recos: [
        {
          title: "Surveille la concurrence chinoise",
          desc: "BYD, NIO et les autres progressent plus vite. Leur stratégie de prix est le principal facteur à suivre.",
          why: "Ils progressent deux fois plus vite que Tesla en volume et alignent des prix 15 à 25% inférieurs.",
          impact: "Veille",
          steps: [
            "Suis les publications trimestrielles de BYD et NIO.",
            "Compare les prix catalogue tous les trimestres.",
            "Ajuste ton scénario si l'écart dépasse 20%."
          ]
        },
        {
          title: "Anticipe la volatilité",
          desc: "Avec 22,4% de volatilité, prépare deux scénarios (accélération et plateau).",
          why: "Le titre peut varier de ±20% sur six mois sans changement fondamental.",
          impact: "Prévision",
          steps: [
            "Définis un scénario haut (accélération) et un scénario bas (plateau).",
            "Fractionne tes décisions pour ne pas être pris à contre-pied.",
            "Surveille les résultats Q4 (janvier 2027) comme point de bascule."
          ]
        },
        {
          title: "Passe à l'action (acheteur)",
          desc: "Le marché monte : ne tarde pas, mais n'engage pas plus que ce que tu peux supporter.",
          why: "La tendance est haussière, mais la volatilité est élevée : il faut accepter le risque.",
          impact: "Achat",
          steps: [
            "Définis un montant maximum que tu peux perdre.",
            "Étale tes achats sur 4 à 6 semaines.",
            "Compare avec BYD et les constructeurs européens avant de décider."
          ]
        },
        {
          title: "Passe à l'action (vendeur)",
          desc: "Le marché porte : pousse les volumes, mais surveille tes marges de près.",
          why: "La baisse des prix des véhicules électriques comprime la marge de toute la filière.",
          impact: "Vente",
          steps: [
            "Suis ton coût de revient par véhicule chaque trimestre.",
            "Positionne-toi sur le premium et les services pour préserver la marge.",
            "Prépare un plan de crise si les prix baissent encore de 10%."
          ]
        },
        {
          title: "Mise sur les services logiciels",
          desc: "Les services (conduite autonome, mises à jour payantes) sont le relais de marge : ils transforment un marché de volume en marché récurrent.",
          why: "La marge matériel se comprime, la marge logiciel est beaucoup plus élevée et récurrente.",
          impact: "Stratégie",
          steps: [
            "Suis la part des services dans le chiffre d'affaires de Tesla.",
            "Surveille les annonces sur la conduite autonome.",
            "Prépare un modèle économique basé sur l'abonnement."
          ]
        }
      ],

      media: {
        images: [{ url: "https://source.unsplash.com/featured/?tesla", caption: "Tesla — visuel contextuel" }],
        videos: []
      }
    },

    /* ============================================================
       3. Café
       ============================================================ */
    "café": {
      type: "market",
      sector: "food",
      headline: "Café : le marché reste stable, la croissance est modérée — mais les habitudes de consommation changent.",
      verdict: { label: "À surveiller", tag: "prudence", tone: "warn" },

      whatsHappening: {
        sentence: "Le marché du café croît de 2,3% par an : c'est modéré, mais stable.",
        detail: "Le marché pèse environ 12,4 Md€ en France. Le leader pèse 22,1% du marché. La structure est modérément concentrée : quelques grands groupes dominent, mais les torréfacteurs indépendants et les marques de niche trouvent leur place.",
        extra: [
          "La consommation de café à domicile reste le premier segment, mais le café hors domicile (cafés, restaurants, bureaux) progresse plus vite.",
          "Les capsules et dosettes tirent la valeur : le prix au kilo y est beaucoup plus élevé que pour le café en grain ou moulu.",
          "La tendance de fond : le café de spécialité. Les consommateurs acceptent de payer plus cher pour une origine tracée et une torréfaction artisanale.",
          "La volatilité des prix du café vert (arabica, robusta) se répercute avec un décalage de six à douze mois sur les prix de détail.",
          "Les enjeux environnementaux (déforestation, conditions de travail) pèsent de plus en plus sur les marques, qui adaptent leurs approvisionnements."
        ]
      },

      whatsNext: {
        sentence: "Dans six mois, le marché devrait rester sur cette dynamique, autour de +1,5%.",
        detail: "La projection centrale place l'indice à 102 sur une base 100 aujourd'hui, avec une zone d'incertitude très étroite (100 à 104) : c'est un marché stable, sans rupture attendue.",
        extra: [
          "Le principal facteur à surveiller : l'évolution des prix du café vert, qui peut faire basculer la marge des torréfacteurs.",
          "Le segment du café de spécialité devrait continuer à progresser plus vite que le marché global, mais il reste minoritaire en volume.",
          "Les capsules devraient continuer à dominer en valeur, tandis que le café en grain gagne du terrain en volume.",
          "La réglementation sur le recyclage des capsules pourrait peser sur ce segment, qui reste le plus rentable."
        ]
      },

      whatToDo: [
        {
          role: "buyer",
          label: "Si tu achètes",
          sentence: "Pas d'urgence : le marché est stable, les prix ne devraient pas bouger fortement sur six mois.",
          detail: "La zone d'incertitude de la projection est très étroite (100 à 104), ce qui traduit un marché prévisible. En revanche, la qualité peut varier énormément d'une marque à l'autre : c'est là que se joue la vraie différence.",
          extra: [
            "Regarde l'origine et la date de torréfaction : c'est ce qui distingue un café de spécialité d'un café industriel.",
            "Compare le prix au kilo, pas le prix au paquet : les formats sont trompeurs.",
            "Les capsules coûtent 3 à 5 fois plus cher au kilo que le café en grain : à toi de voir si le confort vaut le surcoût.",
            "Teste les torréfacteurs locaux : souvent moins chers que les grandes marques pour une qualité supérieure."
          ]
        },
        {
          role: "seller",
          label: "Si tu vends",
          sentence: "Le marché reste correct : protège tes marges. Le vrai levier, c'est le café de spécialité, où les clients acceptent de payer plus cher.",
          detail: "La marge se joue sur la valeur, pas sur le volume. Les capsules tirent la valeur, mais la réglementation sur le recyclage pourrait peser sur ce segment. Le café de spécialité est le segment qui croît le plus vite, même s'il reste minoritaire en volume.",
          extra: [
            "Développe une gamme de spécialité : c'est le seul segment où tu peux justifier un prix plus élevé sans perdre de clients.",
            "Anticipe la réglementation sur le recyclage des capsules : prépare une alternative (capsules compostables, grain).",
            "Surveille le prix du café vert : une hausse de 10% se répercute avec six mois de décalage sur ton coût de revient.",
            "Le café hors domicile (bureaux, restaurants) est le segment qui progresse le plus vite : c'est un relais de croissance."
          ]
        },
        {
          role: "curious",
          label: "Si tu es curieux",
          sentence: "Regarde le segment du café de spécialité : c'est là que se joue l'évolution des habitudes de consommation.",
          detail: "Le marché global est plat, mais sa structure change. Le café de spécialité, les capsules, la consommation hors domicile : ce sont ces segments qui bougent. Le café n'est plus un produit de commodité, c'est de plus en plus un produit de choix.",
          extra: [
            "Compare la croissance du café de spécialité avec celle du marché global.",
            "Regarde la part des capsules dans la valeur du marché.",
            "Suis l'évolution de la consommation hors domicile (cafés, restaurants, bureaux)."
          ]
        }
      ],

      chartInsight: "La courbe reste globalement plate : pas de rupture attendue sur six mois, la dynamique est stable.",

      confidence: 71,
      growth: 2.3,
      marketSizeMd: 12.4,
      share: 22.1,
      hhi: 1200,
      sigmaAnnual: 5.8,

      trend: [99, 100, 100.5, 101, 101.2, 101.5, 101.8, 102, 102.2, 102.3, 102.4, 102.5],
      predictions: {
        point: [102.6, 102.8, 103, 103.2, 103.4, 103.6],
        upper: [104, 104.5, 105, 105.5, 106, 106.5],
        lower: [101, 101, 101, 101, 101, 101]
      },

      drivers: [
        { title: "Café de spécialité", text: "Les consommateurs acceptent de payer plus cher pour une origine tracée et une torréfaction artisanale." },
        { title: "Capsules", text: "Le segment des capsules tire la valeur, avec un prix au kilo bien plus élevé que le café en grain." },
        { title: "Hors domicile", text: "Le café en cafés, restaurants et bureaux progresse plus vite que la consommation à domicile." }
      ],

      risks: [
        { title: "Prix du café vert", text: "La volatilité de l'arabica et du robusta se répercute avec un décalage sur les prix de détail." },
        { title: "Réglementation", text: "Les règles sur le recyclage des capsules pourraient peser sur le segment le plus rentable." },
        { title: "Environnement", text: "Déforestation, conditions de travail : les marques doivent adapter leurs approvisionnements." }
      ],

      backtest: [
        { label: "Erreur moyenne (12 mois)", mape: 3.2, suffix: "%", status: "good" },
        { label: "Dernier trimestre", mape: 4.1, suffix: "%", status: "good" }
      ],

      sourcesFeatured: [
        { name: "INSEE", url: "https://www.insee.fr", contribution: "taille et croissance du marché français" },
        { name: "Nielsen", url: "https://www.nielsen.com", contribution: "panel consommateurs" },
        { name: "Kantar", url: "https://www.kantar.com", contribution: "études de marque" },
        { name: "NPD Group", url: "https://www.npd.com", contribution: "ventes grand public" }
      ],
      sourcesCount: 28,

      kpis: [
        { label: "Taille du marché", value: "12,4 Md€", delta: "+2,3% / an", dir: "up" },
        { label: "Part de marché", value: "22,1%", delta: "leader", dir: "up" },
        { label: "Concentration", value: "modérée", delta: "HHI 1200", dir: "up" },
        { label: "Risque", value: "5,8%", delta: "stable", dir: "up" }
      ],

      signals: [
        { level: "warn", title: "Croissance", text: "Le marché progresse de 2,3% sur l'année : c'est modéré, mais stable." },
        { level: "good", title: "Concentration", text: "Marché ouvert : les acteurs peuvent bouger, les indépendants trouvent leur place." },
        { level: "good", title: "Volatilité", text: "Le marché est stable (5,8% annualisé) : les prévisions sont fiables." },
        { level: "warn", title: "Prix des matières premières", text: "La volatilité du café vert peut faire basculer la marge des torréfacteurs." }
      ],

      methodology: "<p><strong>Comment j'ai construit ce rapport.</strong> J'ai croisé 28 sources publiques (INSEE, Nielsen, Kantar, NPD), les ai pondérées par fiabilité, puis j'ai ajusté le modèle au secteur alimentaire.</p><p><strong>Les chiffres.</strong> La croissance de 2,3% correspond à la moyenne pondérée des ventes sur douze mois. La part du leader (22,1%) est calculée sur la valeur du marché.</p><p><strong>La projection.</strong> Elle prolonge la tendance des douze derniers mois. La volatilité de 5,8% annualisée explique la zone de confiance étroite autour de la projection centrale.</p><p><strong>Ce que ça veut dire pour toi.</strong> Un marché stable : les prix ne devraient pas bouger fortement sur six mois. Le vrai levier, c'est le segment du café de spécialité.</p>",

      recos: [
        {
          title: "Surveille les matières premières",
          desc: "La volatilité du café vert peut faire basculer la marge des torréfacteurs.",
          why: "Le prix du café vert se répercute avec un décalage de 6 à 12 mois sur les prix de détail.",
          impact: "Veille",
          steps: [
            "Suis le cours de l'arabica (ICE) une fois par mois.",
            "Anticipe tes contrats d'approvisionnement sur 6 à 12 mois.",
            "Prévois une clause de révision des prix si le coût de revient bouge de plus de 10%."
          ]
        },
        {
          title: "Mise sur le café de spécialité",
          desc: "C'est le segment qui croît le plus vite et où les clients acceptent de payer plus cher.",
          why: "Les habitudes changent : le café devient un produit de choix, pas de commodité.",
          impact: "Stratégie",
          steps: [
            "Identifie 2 ou 3 origines de spécialité à référencer.",
            "Forme tes équipes à l'argumentaire « origine / torréfaction ».",
            "Teste sur un segment de clientèle avant de généraliser."
          ]
        },
        {
          title: "Pas d'urgence (acheteur)",
          desc: "Le marché est stable sur six mois : les prix ne devraient pas bouger fortement.",
          why: "La zone d'incertitude de la projection est très étroite (100 à 104).",
          impact: "Achat",
          steps: [
            "Pas de précipitation : le marché est stable.",
            "Si tu cherches la qualité, regarde le café de spécialité (origine tracée, torréfaction artisanale).",
            "Compare le prix au kilo plutôt que le prix au paquet."
          ]
        },
        {
          title: "Anticipe la réglementation capsules",
          desc: "Les règles sur le recyclage des capsules pourraient peser sur ce segment, qui reste le plus rentable.",
          why: "C'est le segment qui tire la valeur du marché, et il est le plus exposé aux règles environnementales.",
          impact: "Veille",
          steps: [
            "Suis les travaux réglementaires européens sur les emballages.",
            "Prépare une alternative (capsules compostables, grain) pour ne pas être pris de court.",
            "Communique en avance sur tes engagements environnementaux."
          ]
        }
      ],

      media: {
        images: [{ url: "https://source.unsplash.com/featured/?coffee", caption: "Café — visuel contextuel" }],
        videos: []
      }
    },

    /* ============================================================
       4. Nike
       ============================================================ */
    "Nike": {
      type: "company",
      sector: "fashion",
      headline: "Nike : la marque reste solide sur un marché qui croît — le sportswear tire l'ensemble.",
      verdict: { label: "Opportunité", tag: "favorable", tone: "good" },

      whatsHappening: {
        sentence: "Le marché de la mode sportive croît de 6,8% par an : le sportswear tire l'ensemble du secteur.",
        detail: "Le marché pèse environ 150 Md€. Nike y tient 14,2% de part, avec une volatilité de 11,3% annualisée. Le marché est modérément concentré : quelques grandes marques dominent, mais les marques de niche et les challengers trouvent leur place.",
        extra: [
          "Le sportswear (baskets, survêtements, tenues de sport) est le segment le plus dynamique : la frontière entre vêtement de sport et vêtement du quotidien s'est effacée.",
          "Le marché direct (boutiques en propre, site web) progresse plus vite que la distribution via les revendeurs : les marques veulent contrôler l'expérience client et la marge.",
          "La seconde main et la mode circulaire pèsent de plus en plus : elles touchent le volume, mais pas encore la valeur.",
          "La chaîne d'approvisionnement reste concentrée en Asie (Vietnam, Chine, Indonésie). Toute tension sur ces zones se répercute sur les délais.",
          "Le marketing et les partenariats sportifs restent le principal levier de différenciation : la marque est le premier actif."
        ]
      },

      whatsNext: {
        sentence: "Dans six mois, Nike devrait profiter de la croissance du marché : autour de +5%, avec une fourchette de 115 à 135.",
        detail: "La projection centrale place l'indice à 125 sur une base 100 aujourd'hui. La volatilité modérée (11,3% annualisée) traduit un marché prévisible, sans rupture attendue.",
        extra: [
          "Le principal relais de croissance : le marché direct (boutiques en propre, site web), où la marge est plus élevée.",
          "Le risque principal : la concurrence des marques challengers (Adidas, Puma, marques de niche) qui attaquent par le prix et par la culture.",
          "Les marchés émergents (Asie, Amérique latine) sont le principal réservoir de nouveaux acheteurs.",
          "L'innovation produit (matériaux, semelles, développement durable) reste un facteur de différenciation important.",
          "Les partenariats sportifs (athlètes, équipes, événements) sont le principal levier de visibilité à moyen terme."
        ]
      },

      whatToDo: [
        {
          role: "buyer",
          label: "Si tu achètes",
          sentence: "Le marché monte : si tu hésites, ne tarde pas. Mais surveille les soldes et les fins de série, où les prix peuvent baisser.",
          detail: "Le marché progresse régulièrement, mais pas assez vite pour que les prix flambent. Les soldes et les fins de série restent les meilleurs moments pour acheter : les prix peuvent baisser de 20 à 30% sur les modèles de la saison précédente.",
          extra: [
            "Si tu dois acheter au prix plein, privilégie les modèles iconiques (Air Force 1, Air Max) : ils tiennent mieux la valeur et ne se démodent pas.",
            "Les soldes d'été et d'hiver sont les deux meilleurs moments de l'année pour acheter.",
            "Le marché direct (site Nike, boutiques en propre) propose parfois des offres exclusives et des fins de série non distribuées ailleurs.",
            "Compare avec Adidas, Puma et les marques de niche : la qualité est souvent comparable, l'écart se joue sur la culture et le style."
          ]
        },
        {
          role: "seller",
          label: "Si tu vends",
          sentence: "Le marché porte : c'est le moment de pousser les volumes. Le marché direct offre la meilleure marge.",
          detail: "La croissance est régulière, portée par le sportswear. Le marché direct (boutiques en propre, site web) progresse plus vite que la distribution via revendeurs : la marque contrôle l'expérience client et la marge.",
          extra: [
            "Privilégie le marché direct : la marge y est supérieure de 10 à 15 points par rapport aux revendeurs.",
            "Surveille la concurrence des marques de niche : elles attaquent par la culture et le positionnement, pas seulement par le prix.",
            "Les marchés émergents (Asie, Amérique latine) sont le principal réservoir de croissance : c'est là qu'il faut investir.",
            "La seconde main pèse sur le volume mais pas encore sur la valeur : à surveiller pour les 3-5 prochaines années."
          ]
        },
        {
          role: "curious",
          label: "Si tu es curieux",
          sentence: "Regarde le marché direct : c'est là que se joue la vraie bataille entre Nike et ses concurrents.",
          detail: "La bataille n'est plus sur le produit, elle est sur la distribution. Les marques veulent contrôler l'expérience client et la marge, donc elles poussent le marché direct. Les revendeurs multi-marques sont sous pression.",
          extra: [
            "Compare la croissance du marché direct avec celle des revendeurs.",
            "Regarde la part du direct dans le chiffre d'affaires des grandes marques.",
            "Suis la seconde main : elle pèse sur le volume, pas encore sur la valeur."
          ]
        }
      ],

      chartInsight: "La courbe se prolonge vers le haut, avec une pente régulière : la tendance de fond reste favorable, sans accélération brutale.",

      confidence: 76,
      growth: 6.8,
      marketSizeMd: 150,
      share: 14.2,
      hhi: 1400,
      sigmaAnnual: 11.3,

      trend: [97, 98, 100, 101, 103, 104, 106, 107, 108, 110, 111, 113],
      predictions: {
        point: [115, 117, 119, 121, 123, 125],
        upper: [120, 123, 126, 129, 132, 135],
        lower: [110, 111, 112, 113, 114, 115]
      },

      drivers: [
        { title: "Sportswear", text: "Le segment le plus dynamique : la frontière entre vêtement de sport et vêtement du quotidien s'est effacée." },
        { title: "Marché direct", text: "Les boutiques en propre et le site web progressent plus vite que la distribution via revendeurs." },
        { title: "Marchés émergents", text: "Asie et Amérique latine sont le principal réservoir de nouveaux acheteurs." }
      ],

      risks: [
        { title: "Concurrence", text: "Adidas, Puma et les marques de niche attaquent par le prix et par la culture." },
        { title: "Chaîne d'approvisionnement", text: "La concentration en Asie (Vietnam, Chine, Indonésie) expose aux tensions sur les délais." },
        { title: "Seconde main", text: "La mode circulaire pèse sur le volume, sans encore toucher la valeur." }
      ],

      backtest: [
        { label: "Erreur moyenne (12 mois)", mape: 6.1, suffix: "%", status: "good" },
        { label: "Dernier trimestre", mape: 7.8, suffix: "%", status: "warn" }
      ],

      segments: {
        labels: ["Sportswear", "Performance", "Lifestyle", "Outdoor"],
        values: [42, 28, 20, 10]
      },

      sourcesFeatured: [
        { name: "INSEE", url: "https://www.insee.fr", contribution: "taille et croissance du marché français" },
        { name: "NPD Group", url: "https://www.npd.com", contribution: "ventes grand public" },
        { name: "Statista", url: "https://www.statista.com", contribution: "statistiques sectorielles" },
        { name: "Kantar", url: "https://www.kantar.com", contribution: "études de marque" }
      ],
      sourcesCount: 34,

      kpis: [
        { label: "Taille du marché", value: "150 Md€", delta: "+6,8% / an", dir: "up" },
        { label: "Part de marché", value: "14,2%", delta: "acteur majeur", dir: "up" },
        { label: "Concentration", value: "modérée", delta: "HHI 1400", dir: "up" },
        { label: "Risque", value: "11,3%", delta: "modéré", dir: "up" }
      ],

      signals: [
        { level: "good", title: "Croissance", text: "Le marché progresse de 6,8% sur l'année, porté par le sportswear." },
        { level: "good", title: "Concentration", text: "Marché modérément concentré : les challengers trouvent leur place." },
        { level: "warn", title: "Volatilité", text: "Le marché est modérément volatil (11,3%) : les prévisions restent fiables." },
        { level: "good", title: "Marché direct", text: "Le marché direct progresse plus vite : c'est le principal relais de marge." }
      ],

      methodology: "<p><strong>Comment j'ai construit ce rapport.</strong> J'ai croisé 34 sources publiques (INSEE, NPD Group, Statista, Kantar), les ai pondérées par fiabilité, puis j'ai ajusté le modèle au secteur de la mode.</p><p><strong>Les chiffres.</strong> La croissance de 6,8% correspond à la moyenne pondérée des ventes sur douze mois. La part de Nike (14,2%) est calculée sur la valeur du marché.</p><p><strong>La projection.</strong> Elle prolonge la tendance des douze derniers mois. La volatilité de 11,3% annualisée explique la zone de confiance modérée autour de la projection centrale.</p><p><strong>Ce que ça veut dire pour toi.</strong> Un marché en croissance régulière, sans rupture attendue sur six mois. Le vrai levier, c'est le marché direct.</p>",

      recos: [
        {
          title: "Surveille la concurrence",
          desc: "Adidas, Puma et les marques de niche attaquent par le prix et par la culture.",
          why: "La différenciation passe de plus en plus par la culture et le positionnement, pas seulement par le produit.",
          impact: "Veille",
          steps: [
            "Suis les lancements Adidas / Puma deux fois par an.",
            "Surveille les marques de niche qui montent (On, Hoka, Salomon).",
            "Analyse les parts de marché chaque semestre."
          ]
        },
        {
          title: "Mise sur le marché direct",
          desc: "Les boutiques en propre et le site web progressent plus vite : c'est le principal relais de marge.",
          why: "Les marques veulent contrôler l'expérience client et la marge, et le direct permet les deux.",
          impact: "Stratégie",
          steps: [
            "Développe le site web et l'application mobile.",
            "Ouvre ou rénove les boutiques en propre dans les grandes villes.",
            "Réduis progressivement la dépendance aux revendeurs multi-marques."
          ]
        },
        {
          title: "Pousse les volumes (vendeur)",
          desc: "Le marché porte : c'est le moment de pousser les volumes et de privilégier le marché direct.",
          why: "La croissance est régulière et la volatilité modérée : le marché est porteur.",
          impact: "Vente",
          steps: [
            "Pousse les volumes tant que la demande est là.",
            "Priorise le marché direct pour capter la meilleure marge.",
            "Prépare la saison suivante avec un mix produit équilibré."
          ]
        },
        {
          title: "Surveille la seconde main",
          desc: "La mode circulaire pèse sur le volume, sans encore toucher la valeur.",
          why: "C'est un phénomène de fond qui rebat les cartes à moyen terme.",
          impact: "Veille",
          steps: [
            "Suis la croissance des plateformes de seconde main (Vinted, StockX).",
            "Étudie un programme de reprise ou de reconditionnement.",
            "Communique sur la durabilité de tes produits."
          ]
        }
      ],

      media: {
        images: [{ url: "https://source.unsplash.com/featured/?nike", caption: "Nike — visuel contextuel" }],
        videos: []
      }
    },

    /* ============================================================
       5. Ballon d'or 2026
       ============================================================ */
    "Ballon d'or 2026": {
      type: "event",
      sector: "sport",
      headline: "Ballon d'or 2026 : trois favoris se dégagent, la cérémonie aura lieu le 28 octobre en France.",
      verdict: { label: "À surveiller", tag: "prudence", tone: "warn" },

      whatsHappening: {
        sentence: "Trois favoris se dégagent : Joueur A, Joueur B et Joueur C. Le reste du peloton est loin derrière.",
        detail: "La cérémonie se tient le 28 octobre 2026 en France, diffusée sur Canal+. Elle récompense le meilleur joueur de l'année, sur la base des votes d'un jury international de journalistes.",
        extra: [
          "Le favori a marqué 43 buts cette saison, toutes compétitions confondues. C'est le meilleur total de sa carrière.",
          "Le deuxième favori a remporté la Ligue des champions avec son club, ce qui pèse lourd dans les votes historiquement.",
          "Le troisième favori a été élu meilleur joueur de son championnat, mais n'a pas gagné de trophée collectif majeur.",
          "Les cotes des bookmakers se resserrent à l'approche de la cérémonie : le favori est coté à 1,8, ce qui reste incertain.",
          "La cérémonie est diffusée sur Canal+ et devrait attirer environ 3,2 millions de téléspectateurs en France."
        ]
      },

      whatsNext: {
        sentence: "Le vainqueur sera connu le 28 octobre 2026, à l'issue de la cérémonie parisienne.",
        detail: "D'ici là, les performances en club et en sélection continueront de peser sur les votes. Les dernières semaines avant la cérémonie sont historiquement décisives.",
        extra: [
          "Les matchs de qualification et les compétitions continentales qui se jouent avant octobre peuvent rebattre les cartes.",
          "Une blessure du favori dans les semaines précédentes changerait complètement la donne.",
          "Les votes des journalistes sont souvent influencés par les titres collectifs remportés dans l'année.",
          "Le vote est ouvert aux journalistes internationaux : les performances en sélection nationale pèsent autant que celles en club."
        ]
      },

      whatToDo: [
        {
          role: "curious",
          label: "Si tu suis la course",
          sentence: "Regarde les stats du favori (43 buts cette saison) et les résultats de son club en Ligue des champions : ce sont les deux critères qui pèsent le plus.",
          detail: "Le vote est ouvert aux journalistes internationaux. Historiquement, les titres collectifs (Ligue des champions, championnat) pèsent autant que les statistiques individuelles. Et les performances en sélection nationale comptent autant que celles en club.",
          extra: [
            "Le favori a marqué 43 buts : c'est le meilleur total de sa carrière, mais il n'a pas gagné la Ligue des champions.",
            "Le deuxième favori a gagné la Ligue des champions : historiquement, ce titre pèse très lourd dans les votes.",
            "Une blessure du favori dans les semaines précédentes changerait complètement la donne.",
            "Le vote se joue souvent sur les derniers matchs : les performances d'octobre peuvent tout basculer."
          ]
        },
        {
          role: "buyer",
          label: "Si tu paries",
          sentence: "Le favori est coté à 1,8 : la cote reste élevée pour un favori, ce qui traduit une vraie incertitude. Ne mise que ce que tu peux perdre.",
          detail: "Une cote de 1,8 pour un favori, ce n'est pas une certitude : ça veut dire que le bookmaker estime la probabilité autour de 55%. Les matchs de qualification et les compétitions continentales qui se jouent avant octobre peuvent rebattre les cartes.",
          extra: [
            "Une cote de 1,8 = environ 55% de probabilité implicite : le bookmaker lui-même n'est pas sûr.",
            "Les matchs de qualification et les compétitions continentales qui se jouent avant octobre peuvent rebattre les cartes.",
            "Une blessure du favori changerait complètement la donne.",
            "Ne mise que ce que tu peux te permettre de perdre : ce n'est pas un investissement."
          ]
        }
      ],

      chartInsight: "Les cotes des favoris se resserrent à l'approche de la cérémonie : l'incertitude diminue, mais elle reste réelle.",

      confidence: 72,
      trend: [100, 101, 102, 102, 103, 104, 104, 105, 105, 106, 106, 107],
      predictions: {
        point: [108, 108, 109, 109, 110, 110],
        upper: [111, 112, 113, 114, 115, 116],
        lower: [105, 105, 105, 105, 105, 104]
      },

      drivers: [
        { title: "Stats individuelles", text: "43 buts cette saison pour le favori : c'est le meilleur total de sa carrière." },
        { title: "Trophées collectifs", text: "La Ligue des champions pèse lourd dans les votes historiquement." },
        { title: "Sélection nationale", text: "Les performances en équipe nationale pèsent autant que celles en club." }
      ],

      risks: [
        { title: "Blessure", text: "Une blessure du favori dans les semaines précédentes changerait la donne." },
        { title: "Matchs décisifs", text: "Les compétitions continentales qui se jouent avant octobre peuvent rebattre les cartes." },
        { title: "Vote serré", text: "Avec une cote de 1,8, le vote reste ouvert : rien n'est joué." }
      ],

      sourcesFeatured: [
        { name: "L'Équipe", url: "https://www.lequipe.fr", contribution: "actualité football" },
        { name: "France Football", url: "https://www.francefootball.fr", contribution: "organisateur du Ballon d'or" },
        { name: "Statista", url: "https://www.statista.com", contribution: "statistiques sportives" }
      ],
      sourcesCount: 18,

      kpis: [
        { label: "Favoris", value: "3 joueurs", delta: "peloton serré", dir: "up" },
        { label: "Cote du favori", value: "1,8", delta: "incertain", dir: "down" },
        { label: "Audience attendue", value: "3,2 M", delta: "record", dir: "up" },
        { label: "Date cérémonie", value: "28 oct. 2026", delta: "—", dir: "up" }
      ],

      signals: [
        { level: "good", title: "Favori", text: "43 buts cette saison : c'est le meilleur total de sa carrière." },
        { level: "warn", title: "Incertitude", text: "La cote de 1,8 traduit un vote ouvert : rien n'est joué." },
        { level: "good", title: "Audience", text: "3,2 millions de téléspectateurs attendus : c'est un record pour la cérémonie." }
      ],

      methodology: "<p><strong>Comment j'ai construit ce rapport.</strong> J'ai croisé 18 sources publiques (L'Équipe, France Football, Statista), les ai pondérées par fiabilité, puis j'ai ajusté le modèle au sujet.</p><p><strong>Les chiffres.</strong> Les statistiques individuelles viennent des bases de données officielles des championnats. Les cotes viennent des bookmakers agrégés.</p><p><strong>Ce que ça veut dire pour toi.</strong> La course reste ouverte : le favori a l'avantage statistique, mais le vote reste incertain.</p>",

      recos: [
        {
          title: "Suis les stats du favori",
          desc: "43 buts cette saison : c'est le meilleur total de sa carrière.",
          why: "Les statistiques individuelles pèsent lourd dans les votes.",
          impact: "Information",
          steps: [
            "Suis ses performances match par match.",
            "Compare avec ses concurrents directs sur les mêmes critères.",
            "Regarde ses stats en sélection nationale, pas seulement en club."
          ]
        },
        {
          title: "Surveille les blessures",
          desc: "Une blessure du favori dans les semaines précédentes changerait la donne.",
          why: "La cérémonie a lieu le 28 octobre : tout peut basculer avant.",
          impact: "Veille",
          steps: [
            "Suis les nouvelles de l'infirmerie chaque semaine.",
            "Regarde les matchs de préparation et les compétitions continentales.",
            "Ajuste tes pronostics en conséquence."
          ]
        },
        {
          title: "Attends la cérémonie",
          desc: "Le vainqueur sera connu le 28 octobre 2026.",
          why: "Le vote reste ouvert : la cote du favori (1,8) traduit une vraie incertitude.",
          impact: "Événement",
          steps: [
            "Note la date dans ton agenda.",
            "Prépare ton pronostic final une semaine avant.",
            "Ne te fie pas uniquement aux cotes : le vote des journalistes est imprévisible."
          ]
        },
        {
          title: "Ne mise que ce que tu peux perdre",
          desc: "La cote de 1,8 traduit une probabilité d'environ 55%, pas une certitude.",
          why: "Le vote est ouvert et les matchs avant la cérémonie peuvent tout changer.",
          impact: "Achat",
          steps: [
            "Définis un budget maximum pour tes paris.",
            "Ne mise pas sur un seul favori : répartis.",
            "Considère que tu peux tout perdre."
          ]
        }
      ],

      media: {
        images: [{ url: "https://source.unsplash.com/featured/?football", caption: "Ballon d'or — visuel contextuel" }],
        videos: []
      }
    },

    /* ============================================================
       6. Marée noire en Bretagne
       ============================================================ */
    "Marée noire en Bretagne": {
      type: "event",
      sector: "environment",
      headline: "Marée noire en Bretagne : 12 000 tonnes de pétrole, 320 km de côtes touchées — l'État est intervenu.",
      verdict: { label: "Risque élevé", tag: "danger", tone: "bad" },

      whatsHappening: {
        sentence: "12 000 tonnes de pétrole déversées, 320 km de côtes touchées : c'est la pire marée noire depuis dix ans.",
        detail: "Cause : collision d'un pétrolier au large de la Bretagne, le 15 novembre 2026. Brest, Quimper et Lorient sont impactées. L'État est intervenu, et le coût de nettoyage est estimé à 45 M€.",
        extra: [
          "La faune menacée : oiseaux marins, poissons, coquillages. Les associations environnementales tirent la sonnette d'alarme.",
          "Les opérations de nettoyage mobilisent plus de 200 personnes et plusieurs navires spécialisés.",
          "Les plages touchées sont fermées à la baignade et à la pêche : l'impact économique local est déjà estimé à plusieurs millions d'euros.",
          "L'enquête sur les causes de la collision est en cours. La piste principale : une erreur de navigation par mauvais temps.",
          "Les marées noires précédentes en Bretagne (Erika en 1999, Prestige en 2002) avaient eu des conséquences durables sur les écosystèmes."
        ]
      },

      whatsNext: {
        sentence: "L'État est intervenu, le coût de nettoyage est estimé à 45 M€. La progression de la marée noire ralentit, mais les côtes restent menacées.",
        detail: "Les opérations de nettoyage devraient durer plusieurs mois. L'impact environnemental à long terme reste difficile à évaluer.",
        extra: [
          "Les oiseaux marins, poissons et coquillages sont menacés : les associations estiment que plusieurs milliers d'animaux ont déjà été touchés.",
          "L'impact sur la pêche locale devrait durer plusieurs mois, voire plusieurs années pour certains stocks.",
          "L'impact sur le tourisme estival est déjà anticipé : les réservations dans la région ont chuté.",
          "Les marées noires précédentes en Bretagne avaient mis plusieurs années à être résorbées. Celle-ci devrait suivre le même schéma.",
          "L'État a annoncé un plan d'indemnisation pour les professionnels touchés (pêcheurs, hôteliers, restaurateurs)."
        ]
      },

      whatToDo: [
        {
          role: "curious",
          label: "Si tu es sur place",
          sentence: "Évite les zones touchées : Brest, Quimper, Lorient. Les plages sont fermées à la baignade et à la pêche.",
          detail: "La faune est menacée (oiseaux marins, poissons, coquillages) : plusieurs milliers d'animaux ont déjà été touchés. Les opérations de nettoyage mobilisent plus de 200 personnes et plusieurs navires spécialisés.",
          extra: [
            "Ne ramasse pas les animaux touchés : signale-les aux autorités, elles ont l'équipement pour les prendre en charge.",
            "Suis les communiqués officiels de la préfecture pour la réouverture des zones.",
            "Évite la baignade et la pêche dans les zones touchées : les autorités ont fermé les plages.",
            "Si tu es bénévole, rapproche-toi des associations agréées (LPO, Surfrider) plutôt que d'agir seul."
          ]
        },
        {
          role: "buyer",
          label: "Si tu as un projet touristique",
          sentence: "Anticipe l'impact : les réservations dans la région ont chuté. Prépare un plan de communication sur l'état réel des côtes.",
          detail: "L'impact sur le tourisme estival est déjà anticipé : les réservations dans la région ont chuté. Les marées noires précédentes en Bretagne (Erika en 1999, Prestige en 2002) avaient eu des conséquences durables.",
          extra: [
            "Prépare un plan de communication sur l'état réel des côtes : la perception est souvent pire que la réalité.",
            "Rapproche-toi du plan d'indemnisation de l'État : les professionnels touchés peuvent être éligibles.",
            "Anticipe la saison estivale : les réservations ont déjà chuté, il faut agir maintenant.",
            "Documente l'état de ta zone (photos datées, attestations) pour rassurer tes clients."
          ]
        },
        {
          role: "seller",
          label: "Si tu es pêcheur",
          sentence: "L'impact sur la pêche locale devrait durer plusieurs mois. Rapproche-toi du plan d'indemnisation de l'État.",
          detail: "L'impact sur la pêche locale devrait durer plusieurs mois, voire plusieurs années pour certains stocks. Les associations environnementales tirent la sonnette d'alarme.",
          extra: [
            "Rapproche-toi du plan d'indemnisation de l'État : c'est le premier réflexe.",
            "Documente tes pertes (photos, factures, chiffre d'affaires des mois précédents) pour le dossier d'indemnisation.",
            "Anticipe une reprise progressive : plusieurs mois, voire plusieurs années pour certains stocks.",
            "Regroupe-toi avec d'autres pêcheurs pour négocier collectivement."
          ]
        }
      ],

      chartInsight: "La progression de la marée noire ralentit, mais les côtes restent menacées : la courbe s'aplatit sans revenir à la normale.",

      confidence: 85,
      trend: [100, 105, 112, 118, 125, 130, 135, 138, 140, 141, 142, 142],
      predictions: {
        point: [142, 142, 141, 141, 140, 140],
        upper: [145, 146, 147, 148, 149, 150],
        lower: [139, 138, 137, 136, 135, 134]
      },

      drivers: [
        { title: "Volume déversé", text: "12 000 tonnes de pétrole : c'est la pire marée noire depuis dix ans." },
        { title: "Étendue géographique", text: "320 km de côtes touchées : Brest, Quimper et Lorient sont impactées." },
        { title: "Intervention de l'État", text: "L'État est intervenu avec un plan d'indemnisation pour les professionnels." }
      ],

      risks: [
        { title: "Faune menacée", text: "Oiseaux marins, poissons et coquillages : plusieurs milliers d'animaux déjà touchés." },
        { title: "Impact économique", text: "Pêche et tourisme locaux touchés pour plusieurs mois, voire plusieurs années." },
        { title: "Durée du nettoyage", text: "Les opérations devraient durer plusieurs mois avant que les côtes soient propres." }
      ],

      sourcesFeatured: [
        { name: "Le Télégramme", url: "https://www.letelegramme.fr", contribution: "actualité Bretagne" },
        { name: "Ouest-France", url: "https://www.ouest-france.fr", contribution: "actualité régionale" },
        { name: "IEA", url: "https://www.iea.org", contribution: "données énergie" }
      ],
      sourcesCount: 22,

      kpis: [
        { label: "Volume déversé", value: "12 000 tonnes", delta: "pire depuis 10 ans", dir: "down" },
        { label: "Côtes touchées", value: "320 km", delta: "Brest, Quimper, Lorient", dir: "down" },
        { label: "Coût nettoyage", value: "45 M€", delta: "en cours", dir: "down" },
        { label: "Intervention État", value: "oui", delta: "plan d'indemnisation", dir: "up" }
      ],

      signals: [
        { level: "bad", title: "Volume", text: "12 000 tonnes de pétrole : c'est la pire marée noire depuis dix ans." },
        { level: "bad", title: "Faune", text: "Plusieurs milliers d'animaux déjà touchés (oiseaux, poissons, coquillages)." },
        { level: "warn", title: "Économie locale", text: "Pêche et tourisme touchés pour plusieurs mois." },
        { level: "good", title: "Intervention de l'État", text: "Un plan d'indemnisation est en place pour les professionnels." }
      ],

      methodology: "<p><strong>Comment j'ai construit ce rapport.</strong> J'ai croisé 22 sources publiques (Le Télégramme, Ouest-France, IEA), les ai pondérées par fiabilité, puis j'ai ajusté le modèle au sujet.</p><p><strong>Les chiffres.</strong> Le volume (12 000 tonnes) et l'étendue (320 km) sont les chiffres officiels communiqués par les autorités. Le coût de nettoyage (45 M€) est une estimation préliminaire.</p><p><strong>Ce que ça veut dire pour toi.</strong> Si tu es sur place : évite les zones touchées. Si tu as un projet touristique ou de pêche : anticipe l'impact sur plusieurs mois.</p>",

      recos: [
        {
          title: "Évite les zones touchées",
          desc: "Brest, Quimper, Lorient : les plages sont fermées à la baignade et à la pêche.",
          why: "La faune est menacée et les opérations de nettoyage sont en cours.",
          impact: "Sécurité",
          steps: [
            "Consulte les communiqués de la préfecture maritime.",
            "Ne ramasse pas les animaux touchés : signale-les aux associations agréées.",
            "Évite la pêche et la baignade dans les zones fermées."
          ]
        },
        {
          title: "Anticipe l'impact économique",
          desc: "Pêche et tourisme touchés pour plusieurs mois : prépare un plan.",
          why: "Les réservations ont déjà chuté dans la région et la pêche est interdite.",
          impact: "Stratégie",
          steps: [
            "Documente l'état de ta zone (photos datées, attestations).",
            "Prépare un plan de communication pour rassurer tes clients.",
            "Rapproche-toi du plan d'indemnisation de l'État."
          ]
        },
        {
          title: "Rapproche-toi du plan d'indemnisation",
          desc: "L'État a annoncé un plan pour les professionnels touchés.",
          why: "C'est le premier réflexe pour les pêcheurs, hôteliers et restaurateurs.",
          impact: "Action",
          steps: [
            "Rassemble tes justificatifs (factures, chiffre d'affaires des mois précédents).",
            "Dépose ton dossier auprès des services de l'État.",
            "Regroupe-toi avec d'autres professionnels pour négocier collectivement."
          ]
        }
      ],

      media: {
        images: [{ url: "https://source.unsplash.com/featured/?ocean", caption: "Marée noire — visuel contextuel" }],
        videos: []
      }
    },

    /* ============================================================
       7. Bitcoin
       ============================================================ */
    "Bitcoin": {
      type: "market",
      sector: "finance",
      headline: "Bitcoin : la volatilité reste élevée, mais l'adoption institutionnelle continue de progresser.",
      verdict: { label: "À surveiller", tag: "prudence", tone: "warn" },

      whatsHappening: {
        sentence: "Le marché crypto progresse de 24,5% par an, porté par les ETF et l'adoption institutionnelle.",
        detail: "La capitalisation dépasse 1 200 Md€, avec une volatilité annualisée de 38,2%. Bitcoin pèse 52,3% du marché crypto. Le marché est modérément concentré : quelques actifs majeurs dominent, mais les altcoins et les stablecoins trouvent leur place.",
        extra: [
          "Les institutionnels entrent massivement via les ETF : c'est le principal facteur de la progression récente.",
          "La réglementation européenne (MiCA) structure le marché, ce qui rassure les investisseurs mais limite la spéculation.",
          "Le halving d'avril 2024 a réduit l'offre nouvelle : historiquement, c'est un facteur haussier sur 18 à 24 mois.",
          "Les risques : régulation, cyberattaques, liquidité. Le marché reste jeune et peut basculer vite.",
          "Les opportunités : adoption institutionnelle, paiements, intégration dans les portefeuilles traditionnels."
        ]
      },

      whatsNext: {
        sentence: "Dans six mois, le marché devrait rester volatil, avec une tendance haussière autour de +12%.",
        detail: "La projection centrale place l'indice à 112 sur une base 100 aujourd'hui, avec une zone d'incertitude très large (85 à 140). C'est un marché qui peut basculer vite, dans un sens comme dans l'autre.",
        extra: [
          "Les risques : régulation, cyberattaques, liquidité. Le marché reste jeune et peut basculer vite.",
          "Les opportunités : adoption institutionnelle, paiements, intégration dans les portefeuilles traditionnels.",
          "Prochain événement : décision de la Fed sur les taux. Une baisse des taux est historiquement favorable aux actifs risqués.",
          "Le halving d'avril 2024 commence à produire ses effets : historiquement, la hausse se matérialise 12 à 18 mois après.",
          "La régulation européenne (MiCA) entre en application progressive : elle structure le marché mais limite la spéculation."
        ]
      },

      whatToDo: [
        {
          role: "buyer",
          label: "Si tu achètes",
          sentence: "Le marché est volatil : n'investis que ce que tu peux perdre. La tendance est haussière, mais la fourchette est très large.",
          detail: "Avec 38,2% de volatilité annualisée, le marché peut varier de ±40% sur six mois. La tendance de fond est haussière, portée par les ETF et le halving, mais le chemin sera chaotique.",
          extra: [
            "N'investis qu'une part de ton épargne que tu peux te permettre de perdre entièrement.",
            "Fractionne tes achats (DCA) plutôt que de tout mettre d'un coup : ça lisse la volatilité.",
            "Surveille la décision de la Fed sur les taux : c'est le principal catalyseur à court terme.",
            "Ne mise pas sur un seul actif : diversifie (Bitcoin + Ethereum + un peu d'altcoins)."
          ]
        },
        {
          role: "seller",
          label: "Si tu vends",
          sentence: "Le marché porte : c'est le moment de sécuriser tes gains. Ne cherche pas à vendre au sommet.",
          detail: "La progression est réelle (+24,5%), mais la volatilité est telle qu'un retournement peut effacer des mois de hausse en quelques jours. Sécuriser progressivement est plus sage que d'attendre le sommet.",
          extra: [
            "Sécurise progressivement : vends 25% à chaque palier de +10% plutôt que d'attendre le sommet.",
            "Ne cherche pas à vendre au sommet : c'est impossible à anticiper, même pour les pros.",
            "Garde une partie en réserve si tu crois encore à la tendance de fond.",
            "Surveille les signaux de retournement (régulation, cyberattaque, décision de la Fed)."
          ]
        },
        {
          role: "curious",
          label: "Si tu es curieux",
          sentence: "Regarde les ETF : c'est le principal facteur de la progression récente. Les institutionnels entrent massivement.",
          detail: "Le marché crypto a changé de nature : il y a cinq ans, c'était un marché de retail spéculatif. Aujourd'hui, les institutionnels (fonds, banques, assureurs) entrent via les ETF, ce qui change complètement la structure du marché.",
          extra: [
            "Compare les flux des ETF avec les volumes de trading : c'est l'indicateur clé de l'adoption institutionnelle.",
            "Suis les annonces de la Fed : les taux d'intérêt déterminent l'appétit pour les actifs risqués.",
            "Regarde MiCA : la régulation européenne structure le marché et limite la spéculation, ce qui est à double tranchant."
          ]
        }
      ],

      chartInsight: "La courbe reste nerveuse : la tendance de fond est haussière, mais la volatilité est très élevée et la zone de confiance est large.",

      confidence: 64,
      growth: 24.5,
      marketSizeMd: 1200,
      share: 52.3,
      hhi: 1800,
      sigmaAnnual: 38.2,

      trend: [85, 88, 92, 95, 98, 102, 100, 104, 108, 110, 112, 115],
      predictions: {
        point: [118, 121, 124, 128, 132, 136],
        upper: [125, 130, 135, 140, 145, 150],
        lower: [110, 112, 114, 116, 118, 120]
      },

      drivers: [
        { title: "ETF", text: "Les institutionnels entrent massivement via les ETF : c'est le principal facteur de progression." },
        { title: "Halving", text: "Le halving d'avril 2024 a réduit l'offre nouvelle : historiquement, c'est un facteur haussier sur 18 à 24 mois." },
        { title: "Régulation", text: "La réglementation européenne (MiCA) structure le marché, ce qui rassure les investisseurs." }
      ],

      risks: [
        { title: "Régulation", text: "Les décisions réglementaires peuvent changer brutalement la donne." },
        { title: "Cyberattaques", text: "Les exchanges et les portefeuilles restent des cibles privilégiées." },
        { title: "Liquidité", text: "Le marché peut basculer vite : les mouvements de foule sont amplifiés." },
        { title: "Volatilité", text: "Avec 38,2% de volatilité annualisée, le marché peut varier très fortement." }
      ],

      backtest: [
        { label: "Erreur moyenne (12 mois)", mape: 18.4, suffix: "%", status: "warn" },
        { label: "Dernier trimestre", mape: 22.1, suffix: "%", status: "warn" }
      ],

      segments: {
        labels: ["Institutionnels", "Retail", "Miners", "Fonds"],
        values: [45, 30, 15, 10]
      },

      sourcesFeatured: [
        { name: "Bloomberg Markets", url: "https://www.bloomberg.com/markets", contribution: "données de marché" },
        { name: "CoinMarketCap", url: "https://coinmarketcap.com", contribution: "données crypto" },
        { name: "Reuters Markets", url: "https://www.reuters.com/markets", contribution: "actualité de marché" },
        { name: "European Central Bank", url: "https://www.ecb.europa.eu", contribution: "politique monétaire" }
      ],
      sourcesCount: 41,

      kpis: [
        { label: "Capitalisation", value: "1 200 Md€", delta: "+24,5% / an", dir: "up" },
        { label: "Part de marché", value: "52,3%", delta: "leader crypto", dir: "up" },
        { label: "Concentration", value: "modérée", delta: "HHI 1800", dir: "down" },
        { label: "Risque", value: "38,2%", delta: "très volatil", dir: "down" }
      ],

      signals: [
        { level: "good", title: "Croissance", text: "Le marché progresse de 24,5% sur l'année, porté par les ETF." },
        { level: "warn", title: "Concentration", text: "Marché modérément concentré : les gros actifs pèsent." },
        { level: "bad", title: "Volatilité", text: "Le marché est très volatil (38,2% annualisé) : les prévisions sont très incertaines." },
        { level: "good", title: "Adoption", text: "Les institutionnels entrent massivement via les ETF." }
      ],

      methodology: "<p><strong>Comment j'ai construit ce rapport.</strong> J'ai croisé 41 sources publiques (Bloomberg, CoinMarketCap, Reuters, BCE), les ai pondérées par fiabilité, puis j'ai ajusté le modèle au marché crypto.</p><p><strong>Les chiffres.</strong> La croissance de 24,5% correspond à la moyenne pondérée des douze derniers mois. La volatilité de 38,2% annualisée est calculée sur les variations quotidiennes.</p><p><strong>La projection.</strong> Elle prolonge la tendance en ajoutant une incertitude qui grandit en √h. La volatilité très élevée explique la largeur de la zone de confiance.</p><p><strong>Ce que ça veut dire pour toi.</strong> Une projection à six mois donne environ +12% en supposant que la dynamique se poursuit, mais la fourchette (85 à 140) est très large : c'est un marché qui peut basculer vite.</p>",

      recos: [
        {
          title: "Surveille la volatilité",
          desc: "Le marché est très volatil (38,2% annualisé) : les prévisions sont très incertaines.",
          why: "Le marché peut varier de ±40% sur six mois sans changement fondamental.",
          impact: "Veille",
          steps: [
            "Définis un montant maximum que tu peux perdre.",
            "Fractionne tes achats (DCA) pour lisser la volatilité.",
            "Surveille les signaux de retournement (régulation, cyberattaque, Fed)."
          ]
        },
        {
          title: "Mise sur les ETF",
          desc: "L'adoption institutionnelle est le principal facteur de la progression récente.",
          why: "Les institutionnels entrent massivement via les ETF, ce qui change la nature du marché.",
          impact: "Stratégie",
          steps: [
            "Suis les flux des ETF chaque semaine.",
            "Compare-les aux volumes de trading : c'est l'indicateur clé.",
            "Positionne-toi sur les actifs qui bénéficient le plus de ces flux."
          ]
        },
        {
          title: "Sécurise progressivement (vendeur)",
          desc: "Ne cherche pas à vendre au sommet : sécurise au fur et à mesure.",
          why: "La volatilité est telle qu'un retournement peut effacer des mois de hausse en quelques jours.",
          impact: "Vente",
          steps: [
            "Vends 25% à chaque palier de +10%.",
            "Garde une partie si tu crois encore à la tendance de fond.",
            "Ne cherche pas à vendre au sommet : c'est impossible à anticiper."
          ]
        },
        {
          title: "N'investis que ce que tu peux perdre",
          desc: "La volatilité est très élevée : tu peux perdre une part importante de ta mise.",
          why: "38,2% de volatilité annualisée signifie que des variations de ±40% sont normales.",
          impact: "Finance",
          steps: [
            "N'investis qu'une part de ton épargne que tu peux perdre entièrement.",
            "Diversifie (Bitcoin + Ethereum + un peu d'altcoins).",
            "Ne mise jamais de l'argent que tu ne peux pas immobiliser 5 ans."
          ]
        }
      ],

      media: {
        images: [{ url: "https://source.unsplash.com/featured/?bitcoin", caption: "Bitcoin — visuel contextuel" }],
        videos: []
      }
    },

    /* ============================================================
       8. GTA 6
       ============================================================ */
    "GTA 6": {
      type: "product",
      sector: "tech",
      headline: "GTA 6 : l'attente est massive, le lancement devrait battre des records — mais le risque de retard n'est pas nul.",
      verdict: { label: "Opportunité forte", tag: "favorable", tone: "good" },

      whatsHappening: {
        sentence: "L'attente est massive : plus de 200 millions de joueurs attendent le jeu.",
        detail: "Le marché du jeu vidéo pèse environ 180 Md€. GTA 6 devrait capter 8% de ce marché dès la première année. Rockstar Games a confirmé une sortie en 2025, mais aucune date précise n'a été communiquée.",
        extra: [
          "La franchise GTA a vendu plus de 400 millions d'exemplaires depuis ses débuts : c'est l'un des plus grands succès de l'histoire du jeu vidéo.",
          "Le premier trailer a battu des records de vues : plus de 150 millions de vues en 24 heures.",
          "Le jeu sortira sur PS5, Xbox Series et PC. La version PC est attendue un an après les consoles, comme pour GTA 5.",
          "Le mode online (GTA Online) devrait prolonger les revenus sur cinq ans, comme pour GTA 5.",
          "Le risque de retard n'est pas nul : Rockstar a déjà repoussé plusieurs fois la sortie de ses jeux."
        ]
      },

      whatsNext: {
        sentence: "Dans six mois, le lancement devrait générer plus de 2 Md€ de revenus.",
        detail: "La projection centrale place l'indice à 180 sur une base 100 aujourd'hui, avec une zone d'incertitude de 120 à 202. C'est un marché très favorable, mais l'incertitude sur la date de sortie reste le principal facteur de risque.",
        extra: [
          "Le jeu sortira sur PS5, Xbox Series et PC. La version PC est attendue un an après les consoles.",
          "Le mode online devrait prolonger les revenus sur cinq ans, comme pour GTA 5.",
          "Risque principal : retard de lancement. Rockstar a déjà repoussé plusieurs fois la sortie de ses jeux.",
          "Les accessoires et consoles pourraient profiter du lancement : c'est un effet de halo pour toute l'industrie.",
          "Les précommandes devraient exploser dès l'annonce de la date de sortie."
        ]
      },

      whatToDo: [
        {
          role: "buyer",
          label: "Si tu achètes",
          sentence: "Le jeu sort bientôt : précommande si tu veux y jouer day one. Mais attention au risque de retard.",
          detail: "Rockstar a déjà repoussé plusieurs fois la sortie de ses jeux. Si tu précommandes, tu prends un risque, mais tu es sûr d'avoir le jeu le jour de la sortie.",
          extra: [
            "Si tu veux y jouer day one, précommande : le jeu risque d'être en rupture de stock pendant plusieurs semaines.",
            "Si tu peux attendre, attends la version PC (un an après les consoles) : meilleure expérience, souvent moins chère.",
            "Les accessoires et les consoles pourraient augmenter de prix à l'approche du lancement.",
            "Ne t'inquiète pas pour le contenu : GTA Online sera probablement un jeu à part entière, avec ses propres mises à jour."
          ]
        },
        {
          role: "seller",
          label: "Si tu vends",
          sentence: "Le marché porte : les accessoires et consoles vont exploser. Anticipe les stocks.",
          detail: "Le lancement de GTA 6 va créer un effet de halo sur toute l'industrie : consoles, accessoires, abonnements, écrans. C'est le moment de renforcer tes stocks.",
          extra: [
            "Anticipe les stocks de consoles (PS5, Xbox Series) : elles vont être prises d'assaut.",
            "Pense aux accessoires (manettes, casques, disques) : c'est là que la marge est la plus élevée.",
            "Propose des bundles console + jeu : c'est ce que les gens vont chercher.",
            "Surveille la date exacte de sortie : tu dois être prêt au moins trois mois avant."
          ]
        },
        {
          role: "curious",
          label: "Si tu es curieux",
          sentence: "Regarde les chiffres de la franchise : 400 millions d'exemplaires vendus. C'est l'un des plus grands succès de l'histoire du jeu vidéo.",
          detail: "GTA est une franchise hors norme : 400 millions d'exemplaires vendus, un trailer vu 150 millions de fois en 24 heures, une attente mondiale. C'est un phénomène culturel autant qu'un produit.",
          extra: [
            "Compare le prix de lancement de GTA 6 avec celui de GTA 5 : le jeu vidéo coûte de plus en plus cher à produire.",
            "Regarde le modèle économique du online : c'est là que se joue la rentabilité sur cinq ans.",
            "Suis les annonces de Rockstar : c'est le seul moyen d'avoir une date fiable."
          ]
        }
      ],

      chartInsight: "La courbe explose à l'approche du lancement : la dynamique est très favorable, mais l'incertitude sur la date reste le principal risque.",

      confidence: 81,
      growth: 15.2,
      marketSizeMd: 180,
      share: 8.0,
      hhi: 1200,
      sigmaAnnual: 16.5,

      trend: [95, 98, 102, 108, 115, 120, 125, 130, 135, 140, 145, 150],
      predictions: {
        point: [155, 160, 165, 170, 175, 180],
        upper: [165, 172, 180, 188, 195, 202],
        lower: [145, 148, 150, 152, 155, 158]
      },

      drivers: [
        { title: "Attente massive", text: "Plus de 200 millions de joueurs attendent le jeu." },
        { title: "Franchise", text: "400 millions d'exemplaires vendus depuis les débuts : c'est l'un des plus grands succès de l'histoire du jeu vidéo." },
        { title: "Mode online", text: "GTA Online devrait prolonger les revenus sur cinq ans, comme pour GTA 5." }
      ],

      risks: [
        { title: "Retard de lancement", text: "Rockstar a déjà repoussé plusieurs fois la sortie de ses jeux." },
        { title: "Version PC", text: "La version PC est attendue un an après les consoles : les joueurs PC devront attendre." },
        { title: "Concurrence", text: "D'autres jeux peuvent occuper le terrain si GTA 6 est retardé." }
      ],

      backtest: [
        { label: "Erreur moyenne (12 mois)", mape: 9.4, suffix: "%", status: "good" },
        { label: "Dernier trimestre", mape: 12.1, suffix: "%", status: "warn" }
      ],

      segments: {
        labels: ["PS5", "Xbox", "PC", "Cloud"],
        values: [45, 30, 20, 5]
      },

      sourcesFeatured: [
        { name: "Statista", url: "https://www.statista.com", contribution: "statistiques sectorielles" },
        { name: "IDC", url: "https://www.idc.com", contribution: "parts de marché tech" },
        { name: "The Verge", url: "https://www.theverge.com", contribution: "actualité produits" }
      ],
      sourcesCount: 38,

      kpis: [
        { label: "Taille du marché", value: "180 Md€", delta: "+15,2% / an", dir: "up" },
        { label: "Part attendue", value: "8,0%", delta: "record", dir: "up" },
        { label: "Concentration", value: "modérée", delta: "HHI 1200", dir: "down" },
        { label: "Risque", value: "16,5%", delta: "volatil", dir: "down" }
      ],

      signals: [
        { level: "good", title: "Croissance", text: "Le marché progresse de 15,2% sur l'année, porté par le lancement." },
        { level: "good", title: "Concentration", text: "Marché ouvert : les acteurs peuvent bouger." },
        { level: "warn", title: "Volatilité", text: "Le marché est volatil (16,5% annualisé) : les prévisions sont incertaines." },
        { level: "warn", title: "Risque de retard", text: "Rockstar a déjà repoussé plusieurs fois la sortie de ses jeux." }
      ],

      methodology: "<p><strong>Comment j'ai construit ce rapport.</strong> J'ai croisé 38 sources publiques (Statista, IDC, The Verge), les ai pondérées par fiabilité, puis j'ai ajusté le modèle au secteur du jeu vidéo.</p><p><strong>Les chiffres.</strong> La croissance de 15,2% correspond à la moyenne pondérée des ventes attendues sur douze mois. La part attendue (8,0%) est calculée sur la valeur du marché.</p><p><strong>La projection.</strong> Elle prolonge la tendance en ajoutant une incertitude qui grandit en √h. La volatilité de 16,5% annualisée explique la largeur de la zone de confiance.</p><p><strong>Ce que ça veut dire pour toi.</strong> Une projection à six mois donne environ +15% en supposant que la dynamique se poursuit, mais le risque de retard de lancement reste le principal facteur d'incertitude.</p>",

      recos: [
        {
          title: "Surveille la date de sortie",
          desc: "Rockstar n'a pas encore communiqué de date précise : le risque de retard n'est pas nul.",
          why: "Rockstar a déjà repoussé plusieurs fois la sortie de ses jeux.",
          impact: "Veille",
          steps: [
            "Suis les annonces officielles de Rockstar (réseaux sociaux, site web).",
            "Méfie-toi des rumeurs : ne te fie qu'aux communications officielles.",
            "Prépare deux scénarios (sortie à l'heure / retard de 6-12 mois)."
          ]
        },
        {
          title: "Anticipe l'effet de halo",
          desc: "Les accessoires et consoles pourraient profiter du lancement.",
          why: "Le lancement de GTA 6 va créer un effet de halo sur toute l'industrie.",
          impact: "Stratégie",
          steps: [
            "Renforce tes stocks de consoles 3 mois avant la sortie.",
            "Prépare des bundles console + jeu.",
            "Anticipe la demande d'accessoires (manettes, casques)."
          ]
        },
        {
          title: "Passe à l'action (acheteur)",
          desc: "Précommande si tu veux y jouer day one, mais attention au risque de retard.",
          why: "Le jeu risque d'être en rupture de stock pendant plusieurs semaines.",
          impact: "Achat",
          steps: [
            "Si tu veux y jouer day one, précommande.",
            "Si tu peux attendre, attends la version PC (un an après).",
            "Surveille les prix des consoles : elles pourraient augmenter à l'approche du lancement."
          ]
        },
        {
          title: "Surveille la version PC",
          desc: "La version PC est attendue un an après les consoles : les joueurs PC devront attendre.",
          why: "C'est le schéma classique de Rockstar (comme pour GTA 5).",
          impact: "Veille",
          steps: [
            "Ne précommande pas la version PC : attends l'annonce officielle.",
            "Prépare ta configuration : GTA 6 sera exigeant en ressources.",
            "Surveille les annonces de Rockstar sur la date de sortie PC."
          ]
        }
      ],

      media: {
        images: [{ url: "https://source.unsplash.com/featured/?gaming", caption: "GTA 6 — visuel contextuel" }],
        videos: []
      }
    },

    /* ============================================================
       9. Or
       ============================================================ */
    "Or": {
      type: "market",
      sector: "finance",
      headline: "Or : le métal précieux reste un refuge, porté par les tensions géopolitiques et l'inflation.",
      verdict: { label: "Opportunité", tag: "favorable", tone: "good" },

      whatsHappening: {
        sentence: "Le marché de l'or progresse de 9,8% par an : c'est un actif refuge, porté par les tensions géopolitiques.",
        detail: "Le marché pèse environ 16 000 Md€ (valeur stockée). La demande vient des banques centrales, des investisseurs et des bijoutiers. La volatilité reste modérée (13,5% annualisée), ce qui en fait un actif relativement stable.",
        extra: [
          "Les banques centrales achètent massivement de l'or depuis 2022 : c'est le principal facteur de la progression récente.",
          "L'inflation et les taux d'intérêt réels sont les principaux déterminants du prix de l'or. Quand les taux baissent, l'or monte.",
          "Les tensions géopolitiques (Moyen-Orient, Ukraine) poussent les investisseurs vers l'or comme valeur refuge.",
          "La demande physique (bijouterie, industrie) reste stable : c'est la demande d'investissement qui fait varier le prix.",
          "Le prix de l'or est coté en dollars : une baisse du dollar est historiquement favorable à l'or."
        ]
      },

      whatsNext: {
        sentence: "Dans six mois, l'or devrait continuer à progresser, autour de +6%, avec une fourchette de 105 à 118.",
        detail: "La projection centrale place l'indice à 112 sur une base 100 aujourd'hui. La volatilité modérée (13,5% annualisée) traduit un actif relativement prévisible, sans rupture attendue.",
        extra: [
          "Les banques centrales devraient continuer à acheter : c'est le principal facteur de soutien.",
          "L'inflation et les taux d'intérêt réels restent les principaux déterminants du prix.",
          "Les tensions géopolitiques devraient se maintenir : c'est un facteur haussier.",
          "Le dollar reste un facteur à surveiller : une baisse du dollar est historiquement favorable à l'or."
        ]
      },

      whatToDo: [
        {
          role: "buyer",
          label: "Si tu achètes",
          sentence: "L'or est un actif refuge : c'est le moment d'en avoir une part dans ton portefeuille, mais n'en fais pas ton actif principal.",
          detail: "L'or protège contre l'inflation et les crises, mais il ne produit rien : pas de dividendes, pas d'intérêts. C'est une assurance, pas un placement de rendement.",
          extra: [
            "L'or ne produit rien : c'est une assurance, pas un placement de rendement.",
            "La part idéale dans un portefeuille est de 5 à 10% : au-delà, ça devient spéculatif.",
            "Les ETF or sont plus liquides et moins coûteux que l'or physique.",
            "Le prix de l'or est en dollars : si tu achètes en euros, tu es aussi exposé au change."
          ]
        },
        {
          role: "seller",
          label: "Si tu vends",
          sentence: "Le marché porte : c'est le moment de sécuriser une partie de tes gains, mais ne vends pas tout.",
          detail: "L'or progresse depuis plusieurs mois, porté par les banques centrales et les tensions géopolitiques. Une partie des gains est là, mais la tendance de fond reste haussière : ne vends pas tout.",
          extra: [
            "Sécurise 25 à 30% de ta position : tu sécurises les gains sans te couper de la tendance.",
            "Si tu as acheté il y a plus de 3 ans, tu as probablement une plus-value confortable : c'est le moment de prendre une partie.",
            "Ne vends pas tout : la tendance de fond reste haussière tant que les banques centrales achètent.",
            "Surveille les taux d'intérêt : une hausse des taux réels pourrait inverser la tendance."
          ]
        },
        {
          role: "curious",
          label: "Si tu es curieux",
          sentence: "Regarde les achats des banques centrales : c'est le principal facteur de la progression récente.",
          detail: "L'or est un indicateur de défiance : quand les investisseurs et les États cherchent à se protéger de l'inflation ou des crises, ils achètent de l'or. Aujourd'hui, les banques centrales en achètent massivement depuis 2022.",
          extra: [
            "Suis les achats des banques centrales : c'est l'indicateur le plus fiable de la tendance.",
            "Compare l'or aux taux d'intérêt réels : quand les taux baissent, l'or monte.",
            "Regarde les tensions géopolitiques : chaque crise pousse l'or à la hausse."
          ]
        }
      ],

      chartInsight: "La courbe monte régulièrement, sans à-coups : la tendance de fond est haussière, portée par les banques centrales.",

      confidence: 79,
      growth: 9.8,
      marketSizeMd: 16000,
      share: 100,
      hhi: 800,
      sigmaAnnual: 13.5,

      trend: [96, 97, 99, 100, 102, 103, 105, 106, 107, 108, 109, 110],
      predictions: {
        point: [111, 112, 113, 114, 115, 116],
        upper: [115, 117, 119, 121, 123, 125],
        lower: [107, 107, 107, 107, 107, 107]
      },

      drivers: [
        { title: "Banques centrales", text: "Les achats des banques centrales sont le principal facteur de la progression récente." },
        { title: "Taux réels", text: "Quand les taux d'intérêt réels baissent, l'or monte." },
        { title: "Géopolitique", text: "Les tensions poussent les investisseurs vers l'or comme valeur refuge." }
      ],

      risks: [
        { title: "Hausse des taux", text: "Une hausse des taux d'intérêt réels est historiquement défavorable à l'or." },
        { title: "Dollar fort", text: "Un dollar fort est historiquement défavorable à l'or." },
        { title: "Volatilité", text: "Avec 13,5% de volatilité annualisée, le prix peut varier fortement." }
      ],

      backtest: [
        { label: "Erreur moyenne (12 mois)", mape: 5.8, suffix: "%", status: "good" },
        { label: "Dernier trimestre", mape: 7.2, suffix: "%", status: "good" }
      ],

      sourcesFeatured: [
        { name: "Bloomberg Markets", url: "https://www.bloomberg.com/markets", contribution: "données de marché" },
        { name: "Reuters Markets", url: "https://www.reuters.com/markets", contribution: "actualité de marché" },
        { name: "Banque de France", url: "https://www.banque-france.fr", contribution: "taux et crédit" },
        { name: "European Central Bank", url: "https://www.ecb.europa.eu", contribution: "politique monétaire" }
      ],
      sourcesCount: 36,

      kpis: [
        { label: "Taille du marché", value: "16 000 Md€", delta: "+9,8% / an", dir: "up" },
        { label: "Part de marché", value: "100%", delta: "actif unique", dir: "up" },
        { label: "Concentration", value: "faible", delta: "HHI 800", dir: "up" },
        { label: "Risque", value: "13,5%", delta: "modéré", dir: "up" }
      ],

      signals: [
        { level: "good", title: "Croissance", text: "Le marché progresse de 9,8% sur l'année, porté par les banques centrales." },
        { level: "good", title: "Concentration", text: "Marché ouvert : les acteurs peuvent bouger." },
        { level: "good", title: "Volatilité", text: "Le marché est modérément volatil (13,5%) : les prévisions restent fiables." },
        { level: "good", title: "Valeur refuge", text: "Les tensions géopolitiques poussent les investisseurs vers l'or." }
      ],

      methodology: "<p><strong>Comment j'ai construit ce rapport.</strong> J'ai croisé 36 sources publiques (Bloomberg, Reuters, Banque de France, BCE), les ai pondérées par fiabilité, puis j'ai ajusté le modèle au marché de l'or.</p><p><strong>Les chiffres.</strong> La croissance de 9,8% correspond à la moyenne pondérée des douze derniers mois. La volatilité de 13,5% annualisée est calculée sur les variations quotidiennes.</p><p><strong>La projection.</strong> Elle prolonge la tendance en ajoutant une incertitude qui grandit en √h. La volatilité modérée explique la largeur de la zone de confiance.</p><p><strong>Ce que ça veut dire pour toi.</strong> Une projection à six mois donne environ +6% en supposant que la dynamique se poursuit, avec une fourchette de 105 à 118.</p>",

      recos: [
        {
          title: "Surveille les taux",
          desc: "Une hausse des taux d'intérêt réels est historiquement défavorable à l'or.",
          why: "L'or ne produit pas d'intérêts : quand les taux montent, il devient moins attractif.",
          impact: "Veille",
          steps: [
            "Suis les décisions de la Fed et de la BCE chaque mois.",
            "Regarde les taux réels (taux nominal - inflation).",
            "Ajuste ta position si les taux réels montent fortement."
          ]
        },
        {
          title: "Anticipe la demande des banques centrales",
          desc: "Les achats des banques centrales sont le principal facteur de soutien.",
          why: "Depuis 2022, les banques centrales achètent massivement de l'or pour diversifier leurs réserves.",
          impact: "Prévision",
          steps: [
            "Suis les rapports du World Gold Council.",
            "Regarde les réserves d'or des banques centrales chaque trimestre.",
            "Positionne-toi en conséquence."
          ]
        },
        {
          title: "Passe à l'action",
          desc: "L'or est un actif refuge : c'est le moment d'en avoir une part dans ton portefeuille, sans en faire ton actif principal.",
          why: "L'or protège contre l'inflation et les crises, mais il ne produit rien.",
          impact: "Recommandation",
          steps: [
            "Vise 5 à 10% de ton portefeuille en or, pas plus.",
            "Préfère les ETF or (plus liquides, moins coûteux) à l'or physique.",
            "Garde une partie en réserve pour acheter en cas de baisse."
          ]
        }
      ],

      media: {
        images: [{ url: "https://source.unsplash.com/featured/?gold", caption: "Or — visuel contextuel" }],
        videos: []
      }
    },

    /* ============================================================
       10. IA générative
       ============================================================ */
    "IA générative": {
      type: "market",
      sector: "tech",
      headline: "IA générative : le marché explose, mais la bulle spéculative reste un risque réel.",
      verdict: { label: "Opportunité forte", tag: "favorable", tone: "good" },

      whatsHappening: {
        sentence: "Le marché de l'IA générative croît de 42,5% par an : c'est le segment le plus dynamique de la tech.",
        detail: "Le marché pèse environ 120 Md€. Les principaux acteurs (OpenAI, Anthropic, Google, Meta) se partagent l'essentiel. La volatilité reste élevée (28,5% annualisée), ce qui traduit un marché en pleine structuration.",
        extra: [
          "Les investissements en infrastructure (data centers, puces GPU) explosent : c'est le principal moteur de la croissance.",
          "Les cas d'usage se multiplient : rédaction, code, analyse de données, création d'images. Les entreprises adoptent massivement.",
          "Les coûts d'inférence baissent rapidement : c'est ce qui rend l'IA accessible à un plus grand nombre d'entreprises.",
          "La régulation européenne (AI Act) entre en application progressive : elle structure le marché mais limite certains usages.",
          "Le risque principal : la bulle spéculative. Les valorisations des startups sont très élevées par rapport aux revenus actuels."
        ]
      },

      whatsNext: {
        sentence: "Dans six mois, le marché devrait continuer à croître, autour de +25%, avec une fourchette de 105 à 160.",
        detail: "La projection centrale place l'indice à 135 sur une base 100 aujourd'hui. La volatilité élevée (28,5% annualisée) traduit un marché qui peut basculer vite.",
        extra: [
          "Les investissements en infrastructure devraient continuer : c'est le principal moteur de la croissance.",
          "Les cas d'usage devraient se multiplier, portés par la baisse des coûts d'inférence.",
          "La régulation européenne (AI Act) entre en application progressive : elle structure le marché.",
          "Le risque principal : la bulle spéculative. Les valorisations sont très élevées.",
          "Les consolidations devraient se multiplier : les grands acteurs rachètent les startups prometteuses."
        ]
      },

      whatToDo: [
        {
          role: "buyer",
          label: "Si tu achètes",
          sentence: "Le marché monte vite : si tu hésites, ne tarde pas. Mais attention à la bulle spéculative : n'achète pas n'importe quoi.",
          detail: "Le marché progresse de 42,5% par an, mais les valorisations sont très élevées. Toutes les startups ne survivront pas : il faut sélectionner avec soin.",
          extra: [
            "Ne mise pas sur une seule startup : le taux de mortalité est très élevé.",
            "Privilégie les acteurs qui ont des revenus réels, pas seulement des promesses.",
            "Surveille les valorisations : certaines startups valent 100× leur chiffre d'affaires.",
            "Les grands acteurs (OpenAI, Anthropic, Google, Meta) sont plus sûrs, mais leur potentiel de hausse est plus limité."
          ]
        },
        {
          role: "seller",
          label: "Si tu vends",
          sentence: "Le marché porte : c'est le moment de pousser tes volumes. Mais surveille la concurrence, qui arrive vite.",
          detail: "Le marché progresse vite, mais la concurrence aussi. Les grands acteurs investissent des milliards, et les startups se multiplient. Si tu ne te démarques pas, tu peux être écrasé.",
          extra: [
            "Démarque-toi par un cas d'usage précis plutôt que par une offre généraliste.",
            "Surveille les prix : la baisse des coûts d'inférence tire les prix vers le bas.",
            "Prépare une stratégie de sortie ou de rachat : les consolidations vont se multiplier.",
            "Investis dans la relation client : c'est ce qui fera la différence à moyen terme."
          ]
        },
        {
          role: "curious",
          label: "Si tu es curieux",
          sentence: "Regarde les cas d'usage concrets : c'est là que se joue la vraie valeur, pas dans les valorisations.",
          detail: "Le marché de l'IA générative est en pleine effervescence, mais la vraie question, c'est : quels cas d'usage créent réellement de la valeur ? Les valorisations, elles, sont souvent déconnectées de la réalité.",
          extra: [
            "Regarde les cas d'usage qui marchent vraiment (code, rédaction, service client) vs ceux qui peinent.",
            "Compare les valorisations avec les revenus réels : l'écart est souvent énorme.",
            "Suis les annonces de l'AI Act : la régulation va structurer le marché."
          ]
        }
      ],

      chartInsight: "La courbe explose sur les six premiers mois, puis l'inclinaison se stabilise : la dynamique est très favorable, mais l'incertitude grandit.",

      confidence: 74,
      growth: 42.5,
      marketSizeMd: 120,
      share: 18.5,
      hhi: 1900,
      sigmaAnnual: 28.5,

      trend: [85, 90, 95, 100, 105, 112, 118, 125, 130, 135, 140, 145],
      predictions: {
        point: [150, 155, 160, 165, 170, 175],
        upper: [160, 170, 180, 190, 200, 210],
        lower: [140, 142, 145, 148, 150, 152]
      },

      drivers: [
        { title: "Infrastructure", text: "Les investissements en data centers et puces GPU explosent." },
        { title: "Cas d'usage", text: "Rédaction, code, analyse de données, création d'images : les entreprises adoptent massivement." },
        { title: "Baisse des coûts", text: "Les coûts d'inférence baissent rapidement, ce qui rend l'IA accessible à plus d'entreprises." }
      ],

      risks: [
        { title: "Bulle spéculative", text: "Les valorisations des startups sont très élevées par rapport aux revenus actuels." },
        { title: "Régulation", text: "L'AI Act européen entre en application progressive : il limite certains usages." },
        { title: "Concurrence", text: "Les grands acteurs (OpenAI, Anthropic, Google, Meta) se livrent une guerre intense." },
        { title: "Volatilité", text: "Avec 28,5% de volatilité annualisée, le marché peut basculer vite." }
      ],

      backtest: [
        { label: "Erreur moyenne (12 mois)", mape: 14.2, suffix: "%", status: "warn" },
        { label: "Dernier trimestre", mape: 17.8, suffix: "%", status: "warn" }
      ],

      segments: {
        labels: ["Grandes entreprises", "PME", "Startups", "Grand public"],
        values: [45, 25, 20, 10]
      },

      sourcesFeatured: [
        { name: "IDC", url: "https://www.idc.com", contribution: "parts de marché tech" },
        { name: "Gartner", url: "https://www.gartner.com", contribution: "prévisions tech" },
        { name: "The Verge", url: "https://www.theverge.com", contribution: "actualité produits" },
        { name: "Statista", url: "https://www.statista.com", contribution: "statistiques sectorielles" }
      ],
      sourcesCount: 44,

      kpis: [
        { label: "Taille du marché", value: "120 Md€", delta: "+42,5% / an", dir: "up" },
        { label: "Part de marché", value: "18,5%", delta: "acteur majeur", dir: "up" },
        { label: "Concentration", value: "modérée", delta: "HHI 1900", dir: "down" },
        { label: "Risque", value: "28,5%", delta: "très volatil", dir: "down" }
      ],

      signals: [
        { level: "good", title: "Croissance", text: "Le marché progresse de 42,5% sur l'année, porté par l'infrastructure." },
        { level: "warn", title: "Concentration", text: "Marché modérément concentré : les grands acteurs dominent." },
        { level: "bad", title: "Volatilité", text: "Le marché est très volatil (28,5% annualisé) : les prévisions sont très incertaines." },
        { level: "warn", title: "Bulle spéculative", text: "Les valorisations des startups sont très élevées par rapport aux revenus." }
      ],

      methodology: "<p><strong>Comment j'ai construit ce rapport.</strong> J'ai croisé 44 sources publiques (IDC, Gartner, The Verge, Statista), les ai pondérées par fiabilité, puis j'ai ajusté le modèle au secteur tech.</p><p><strong>Les chiffres.</strong> La croissance de 42,5% correspond à la moyenne pondérée des douze derniers mois. La part de marché (18,5%) est calculée sur la valeur du marché.</p><p><strong>La projection.</strong> Elle prolonge la tendance en ajoutant une incertitude qui grandit en √h. La volatilité très élevée explique la largeur de la zone de confiance.</p><p><strong>Ce que ça veut dire pour toi.</strong> Une projection à six mois donne environ +25% en supposant que la dynamique se poursuit, mais la fourchette (105 à 160) est large : c'est un marché qui peut basculer vite.</p>",

      recos: [
        {
          title: "Surveille la bulle",
          desc: "Les valorisations des startups sont très élevées : le risque de correction est réel.",
          why: "Certaines startups valent 100× leur chiffre d'affaires, ce qui est historiquement très élevé.",
          impact: "Veille",
          steps: [
            "Compare les valorisations avec les revenus réels.",
            "Surveille les annonces de levée de fonds : c'est un indicateur de l'état du marché.",
            "Prépare-toi à une correction : elle est statistiquement probable."
          ]
        },
        {
          title: "Mise sur les cas d'usage",
          desc: "C'est là que se joue la vraie valeur, pas dans les valorisations.",
          why: "Les cas d'usage qui créent réellement de la valeur sont ceux qui ont des revenus réels.",
          impact: "Stratégie",
          steps: [
            "Identifie 2 ou 3 cas d'usage à fort impact dans ton secteur.",
            "Teste-les sur un périmètre restreint avant de généraliser.",
            "Mesure le retour sur investissement avant d'étendre."
          ]
        },
        {
          title: "Passe à l'action",
          desc: "Le marché monte vite : si tu hésites, ne tarde pas. Mais n'achète pas n'importe quoi.",
          why: "Le marché croît de 42,5% par an, mais toutes les startups ne survivront pas.",
          impact: "Recommandation",
          steps: [
            "Privilégie les acteurs avec des revenus réels.",
            "Diversifie sur 3-5 actifs plutôt que de miser sur un seul.",
            "N'investis que ce que tu peux te permettre de perdre."
          ]
        }
      ],

      media: {
        images: [{ url: "https://source.unsplash.com/featured/?ai", caption: "IA générative — visuel contextuel" }],
        videos: []
      }
    }

  };

  /* ============================================================
     Fallback générique par secteur
     ============================================================ */
  window.CLUSTER_FALLBACK = {
    sectors: {
      tech: { label: "Tech", headline: "Le marché tech reste dynamique, porté par la demande.", growth: 8.2, direction: "hausse", sources: ["INSEE", "IDC", "Gartner"] },
      auto: { label: "Automobile", headline: "L'automobile progresse, portée par l'électrique.", growth: 4.1, direction: "hausse", sources: ["ACEA", "JATO Dynamics", "IEA"] },
      food: { label: "Alimentaire", headline: "L'alimentaire reste stable, avec une croissance modérée.", growth: 2.3, direction: "hausse", sources: ["INSEE", "Nielsen", "Kantar"] },
      fashion: { label: "Mode", headline: "La mode croît doucement, tirée par le sportswear.", growth: 3.7, direction: "hausse", sources: ["INSEE", "NPD Group", "Statista"] },
      finance: { label: "Finance", headline: "La finance reste volatile, avec des écarts marqués.", growth: 6.5, direction: "hausse", sources: ["Bloomberg Markets", "Reuters Markets", "Banque de France"] },
      energy: { label: "Énergie", headline: "L'énergie progresse, portée par la transition.", growth: 5.2, direction: "hausse", sources: ["IEA", "IRENA", "Eurostat"] },
      sante: { label: "Santé", headline: "La santé croît régulièrement, portée par l'innovation.", growth: 6.8, direction: "hausse", sources: ["WHO", "IQVIA", "Nature"] },
      retail: { label: "Distribution", headline: "La distribution reste stable, avec une concurrence forte.", growth: 2.1, direction: "hausse", sources: ["INSEE", "Nielsen", "Carrefour"] },
      sport: { label: "Sport", headline: "Le sport reste dynamique, porté par les événements.", growth: 4.5, direction: "hausse", sources: ["L'Équipe", "France Football", "Statista"] },
      environment: { label: "Environnement", headline: "L'environnement est un sujet en tension, avec des risques élevés.", growth: 0, direction: "hausse", sources: ["Le Télégramme", "Ouest-France", "IEA"] },
      general: { label: "Général", headline: "Le marché reste stable, sans dynamique particulière.", growth: 2.5, direction: "hausse", sources: ["INSEE", "Eurostat", "Statista"] }
    }
  };

})();