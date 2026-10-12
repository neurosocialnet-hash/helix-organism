import * as THREE from "three";


export class MarketHelix {

  constructor(scene, options = {}) {

    this.scene = scene;

    this.params = {

      height:
        options.height ?? 18,

      radius:
        options.radius ?? 3.2,

      turns:
        options.turns ?? 4.5,

      points:
        options.points ?? 900,

      separation:
        options.separation ?? 1.0,

      phase:
        options.phase ?? Math.PI,

      ...options

    };


    // ==================================================
    // MAIN GROUP
    // ==================================================

    this.group =
      new THREE.Group();

    scene.add(
      this.group
    );


    // ==================================================
    // STRANDS
    // ==================================================

    this.strandA =
      this.createStrand(
        0x00e5ff
      );

    this.strandB =
      this.createStrand(
        0xff4bd8
      );


    // ==================================================
    // CONNECTORS
    // ==================================================

    this.connectors =
      this.createConnectors();


    // ==================================================
    // NODES
    // ==================================================

    this.nodes =
      this.createNodes();


    this.group.add(
      this.strandA,
      this.strandB,
      this.connectors,
      this.nodes
    );


    // ==================================================
    // ASSET ZONES
    // ==================================================

    this.assetZones = {

      spy: { start: 0, end: 6 },

      qqq: { start: 7, end: 13 },

      vix: { start: 14, end: 20 },

      gld: { start: 21, end: 27 },

      tlt: { start: 28, end: 34 },

      btc: { start: 35, end: 41 },
      ibex: { start: 42, end: 49 },
      ftse: { start: 50, end: 57 },
      dax: { start: 58, end: 65 },
      cac: { start: 66, end: 72 },
      eurostoxx: { start: 73, end: 79 }

    };


    // ==================================================
    // ASSET COLORS
    // ==================================================

    this.assetColors = {

      spy:
        new THREE.Color(
          0x00e5ff
        ),

      qqq:
        new THREE.Color(
          0x369cff
        ),

      vix:
        new THREE.Color(
          0xff9f43
        ),

      gld:
        new THREE.Color(
          0xffd84d
        ),

      tlt:
        new THREE.Color(
          0x7ee787
        ),

      btc:
        new THREE.Color(
          0xf7931a
        ),
      ibex: new THREE.Color(0xff5d8f),
      ftse: new THREE.Color(0x8c7bff),
      dax: new THREE.Color(0x40e0d0),
      cac: new THREE.Color(0x4f8cff),
      eurostoxx: new THREE.Color(0xd8ff52)

    };


    this.assetColorsNegative = {

      spy:
        new THREE.Color(
          0x167a98
        ),

      qqq:
        new THREE.Color(
          0x235f91
        ),

      vix:
        new THREE.Color(
          0xd65c28
        ),

      gld:
        new THREE.Color(
          0xc49b18
        ),

      tlt:
        new THREE.Color(
          0x3f8d55
        ),

      btc:
        new THREE.Color(
          0xb76810
        ),
      ibex: new THREE.Color(0x8f3155),
      ftse: new THREE.Color(0x544a99),
      dax: new THREE.Color(0x247f76),
      cac: new THREE.Color(0x2b518e),
      eurostoxx: new THREE.Color(0x758d2d)

    };


    // ==================================================
    // NODE METADATA
    // ==================================================

    this.nodeMeta =
      [];


    this.assignAssetZones();

  }


  // ====================================================
  // CURVE
  // ====================================================

  createCurve(
    phase,
    radiusScale = 1
  ) {

    const pts =
      [];

    const p =
      this.params;


    for (
      let i = 0;
      i < p.points;
      i++
    ) {

      const t =
        i /
        (p.points - 1);


      const theta =
        t *
        Math.PI *
        2 *
        p.turns +
        phase;


      const y =
        (t - 0.5) *
        p.height;


      const r =
        p.radius *
        radiusScale;


      pts.push(
        new THREE.Vector3(

          Math.cos(theta) *
            r,

          y,

          Math.sin(theta) *
            r

        )
      );

    }


    return new THREE.CatmullRomCurve3(
      pts
    );

  }


  // ====================================================
  // STRAND
  // ====================================================

  createStrand(hex) {

    const curve =
      this.createCurve(
        0
      );


    const geometry =
      new THREE.TubeGeometry(
        curve,
        360,
        0.055,
        8,
        false
      );


    const material =
      new THREE.MeshBasicMaterial({

        color:
          hex,

        transparent:
          true,

        opacity:
          0.95

      });


    return new THREE.Mesh(
      geometry,
      material
    );

  }


  // ====================================================
  // CONNECTORS
  // ====================================================

  createConnectors() {

    const group =
      new THREE.Group();


    const p =
      this.params;


    this.connectorMaterial =
      new THREE.LineBasicMaterial({

        color:
          0x6f8cff,

        transparent:
          true,

        opacity:
          0.32

      });


    const curveA =
      this.createCurve(
        0
      );


    const curveB =
      this.createCurve(
        p.phase
      );


    const count =
      95;


    this.connectorLines =
      [];


    for (
      let i = 0;
      i < count;
      i++
    ) {

      const t =
        i /
        (count - 1);


      const a =
        curveA.getPointAt(
          t
        );


      const b =
        curveB.getPointAt(
          t
        );


      const geometry =
        new THREE.BufferGeometry()
          .setFromPoints([
            a,
            b
          ]);


      const line =
        new THREE.Line(
          geometry,
          this.connectorMaterial
        );


      this.connectorLines.push(
        line
      );


      group.add(
        line
      );

    }


    return group;

  }


  // ====================================================
  // NODES
  // ====================================================

  createNodes() {

    const group =
      new THREE.Group();


    const geometry =
      new THREE.SphereGeometry(
        0.09,
        8,
        8
      );


    this.nodeMaterialA =
      new THREE.MeshBasicMaterial({

        color:
          0x00e5ff,

        transparent:
          true,

        opacity:
          1

      });


    this.nodeMaterialB =
      new THREE.MeshBasicMaterial({

        color:
          0xff4bd8,

        transparent:
          true,

        opacity:
          1

      });


    this.baseColorA =
      new THREE.Color(
        0x00e5ff
      );


    this.baseColorB =
      new THREE.Color(
        0xff4bd8
      );


    this.riskColor =
      new THREE.Color(
        0xff3b30
      );


    const curveA =
      this.createCurve(
        0
      );


    const curveB =
      this.createCurve(
        Math.PI
      );


    this.nodesA =
      [];


    this.nodesB =
      [];


    for (
      let i = 0;
      i < 80;
      i++
    ) {

      const t =
        i / 79;


      const a =
        new THREE.Mesh(
          geometry,
          this.nodeMaterialA
        );


      const b =
        new THREE.Mesh(
          geometry,
          this.nodeMaterialB
        );


      a.position.copy(
        curveA.getPointAt(
          t
        )
      );


      b.position.copy(
        curveB.getPointAt(
          t
        )
      );


      a.visible =
        true;

      b.visible =
        true;


      this.nodesA.push(
        a
      );


      this.nodesB.push(
        b
      );


      group.add(
        a,
        b
      );

    }


    return group;

  }


  // ====================================================
  // ASSET ZONES
  // ====================================================

  assignAssetZones() {

    const symbols = [
      "spy",
      "qqq",
      "vix",
      "gld",
      "tlt",
      "btc",
      "ibex",
      "ftse",
      "dax",
      "cac",
      "eurostoxx"
    ];


    for (
      let i = 0;
      i < 80;
      i++
    ) {

      let asset =
        "btc";


      for (
        const symbol of symbols
      ) {

        const zone =
          this.assetZones[
            symbol
          ];


        if (
          i >= zone.start &&
          i <= zone.end
        ) {

          asset =
            symbol;

          break;

        }

      }


      this.nodeMeta[i] = {

        index:
          i,

        asset:
          asset

      };

    }

  }


  // ====================================================
  // FINANCIAL STATE
  // ====================================================

  setFinancialState(
    state
  ) {

    const volatility =
      THREE.MathUtils.clamp(
        state.volatility ?? 0.3,
        0,
        1
      );


    const institutional =
      THREE.MathUtils.clamp(
        state.institutionalFlow ?? 0.5,
        0,
        1
      );


    const sentiment =
      THREE.MathUtils.clamp(
        state.sentiment ?? 0.5,
        0,
        1
      );


    const volume =
      THREE.MathUtils.clamp(
        state.volume ?? 0.5,
        0,
        1
      );


    const correlation =
      THREE.MathUtils.clamp(
        state.correlation ?? 0.5,
        0,
        1
      );


    const risk =
      THREE.MathUtils.clamp(
        state.risk ?? 0.3,
        0,
        1
      );


    // ==================================================
    // STRAND INTENSITY
    // ==================================================

    this.strandA.material.opacity =
      0.45 +
      institutional * 0.55;


    this.strandB.material.opacity =
      0.45 +
      sentiment * 0.55;


    // ==================================================
    // VOLATILITY
    // ==================================================

    this.group.scale.x =
      1 +
      volatility * 0.25;


    this.group.scale.z =
      1 +
      volatility * 0.25;


    // ==================================================
    // BASE NODE SIZE
    // ==================================================

    const baseScale =
      0.7 +
      volume * 0.65;


    // ==================================================
    // ASSET DATA
    // ==================================================

    const assets =
      state.assets ?? {};


    // ==================================================
    // NODE VISUALIZATION
    // ==================================================

    for (
      let i = 0;
      i < 80;
      i++
    ) {

      const meta =
        this.nodeMeta[i];


      const symbol =
        meta.asset;


      const asset =
        assets[symbol];


      const change =
        Number(
          asset?.change
        );


      const safeChange =
        Number.isFinite(
          change
        )
          ? change
          : 0;


      // ----------------------------------------------
      // MOVEMENT NORMALIZATION
      // ----------------------------------------------

      const movement =
        THREE.MathUtils.clamp(
          Math.abs(
            safeChange
          ) / 3,
          0,
          1
        );


      // ----------------------------------------------
      // NODE SCALE
      // ----------------------------------------------

      const nodeScale =
        baseScale *
        (
          0.85 +
          movement * 0.7
        );


      this.nodesA[i]
        .scale
        .setScalar(
          nodeScale
        );


      this.nodesB[i]
        .scale
        .setScalar(
          nodeScale
        );


      // ----------------------------------------------
      // TARGET COLORS
      // ----------------------------------------------

      const positiveColor =
        this.assetColors[
          symbol
        ];


      const negativeColor =
        this.assetColorsNegative[
          symbol
        ];


      const targetColor =
        safeChange >= 0
          ? positiveColor
          : negativeColor;


      // ----------------------------------------------
      // RISK BLEND
      // ----------------------------------------------

      const finalColor =
        targetColor
          .clone()
          .lerp(
            this.riskColor,
            risk * 0.35
          );


      // ----------------------------------------------
      // NODE A
      // ----------------------------------------------

      this.nodesA[i].material.color
        .copy(
          finalColor
        );


      // ----------------------------------------------
      // NODE B
      // ----------------------------------------------

      const strandBColor =
        this.baseColorB
          .clone()
          .lerp(
            finalColor,
            0.28
          );


      this.nodesB[i].material.color
        .copy(
          strandBColor
        );


      // ----------------------------------------------
      // SIGNAL INTENSITY
      // ----------------------------------------------

      const intensity =
        0.35 +
        movement * 0.65;


      this.nodesA[i]
        .material
        .opacity =
          intensity;


      this.nodesB[i]
        .material
        .opacity =
          intensity;


      // ----------------------------------------------
      // ALWAYS VISIBLE
      // ----------------------------------------------

      this.nodesA[i].visible =
        true;

      this.nodesB[i].visible =
        true;

    }


    // ==================================================
    // CONNECTORS
    // ==================================================

    for (
      let i = 0;
      i < this.connectorLines.length;
      i++
    ) {

      this.connectorLines[i].visible =
        true;

    }


    this.connectorMaterial.opacity =
      0.12 +
      correlation * 0.45;

  }


  // ====================================================
  // ROTATION
  // ====================================================

  rotate(
    deltaY,
    deltaX = 0
  ) {

    this.group.rotation.y +=
      deltaY;

    this.group.rotation.x +=
      deltaX;

  }

}
