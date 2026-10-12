// ======================================================
// TEMPERATURE VIEW — STANDALONE PROTOTYPE
// ======================================================

const TemperatureView = {

  // ----------------------------------------------------
  // CONFIGURACIÓN BASE
  // ----------------------------------------------------

  diameter:
    "10cm",

  particleCount:
    3600,

  baseRadius:
    180,

  particleJitter:
    1.8,

  background:
    "#02070c",

  particleColor:
    "rgba(110, 215, 255, 0.72)",

  guideColor:
    "rgba(110, 215, 255, 0.10)",

  // ----------------------------------------------------
  // ESTADO INTERNO
  // ----------------------------------------------------

  canvas:
    null,

  context:
    null,

  container:
    null,

  width:
    0,

  height:
    0,

  particles:
    [],

  animationFrame:
    null,


  // ====================================================
  // INIT
  // ====================================================

  init() {

    if (
      this.canvas
    ) {

      return this;

    }


    this.createView();


    this.createParticles();


    this.resize();


    this.bindEvents();


    this.animate();


    return this;

  },


  // ====================================================
  // CREATE VIEW
  // ====================================================

  createView() {

    this.container =
      document.createElement(
        "div"
      );


    this.container.id =
      "temperature-standalone";


    this.container.innerHTML = `

      <div
        class="temperature-standalone-stage"
      >

        <canvas
          id="temperatureStandaloneCanvas"
        ></canvas>

      </div>

    `;


    document.body.appendChild(
      this.container
    );


    this.canvas =
      this.container.querySelector(
        "#temperatureStandaloneCanvas"
      );


    this.context =
      this.canvas.getContext(
        "2d"
      );


    this.injectStyle();

  },


  // ====================================================
  // STYLE
  // ====================================================

  injectStyle() {

    const style =
      document.createElement(
        "style"
      );


    style.id =
      "temperature-standalone-style";


    style.textContent = `

      #temperature-standalone {

        position:
          fixed;

        inset:
          0;

        width:
          100vw;

        height:
          100vh;

        background:
          ${this.background};

        overflow:
          hidden;

        z-index:
          99990;

      }


      .temperature-standalone-stage {

        position:
          absolute;

        inset:
          0;

        width:
          100%;

        height:
          100%;

        display:
          flex;

        align-items:
          center;

        justify-content:
          center;

      }


      #temperatureStandaloneCanvas {

        position:
          absolute;

        left:
          50%;

        top:
          50%;

        width:
          ${this.diameter};

        height:
          ${this.diameter};

        transform:
          translate(
            -50%,
            -50%
          );

        display:
          block;

        overflow:
          visible;

        user-select:
          none;

        -webkit-user-select:
          none;

      }

    `;


    document.head.appendChild(
      style
    );

  },


  // ====================================================
  // PARTICLE GENERATION
  // ====================================================

  createParticles() {

    this.particles =
      [];


    for (
      let i = 0;
      i < this.particleCount;
      i++
    ) {

      const normalized =
        i /
        this.particleCount;


      const angle =
        normalized *
        Math.PI *
        2;


      /*
       * Microvariación radial.
       *
       * La circunferencia sigue siendo
       * perfectamente legible, pero los
       * puntos no parecen generados por
       * una línea matemática perfecta.
       */

      const jitter =
        (
          Math.sin(
            i *
            0.83
          ) *
          0.65
        )

        +

        (
          Math.sin(
            i *
            2.17
          ) *
          0.35
        );


      /*
       * Variación diminuta del ángulo
       * para evitar aspecto mecánico.
       */

      const angularJitter =
        Math.sin(
          i *
          0.37
        ) *
        0.00055;


      this.particles.push({

        index:
          i,

        angle:
          angle +
          angularJitter,

        radiusOffset:
          jitter *
          this.particleJitter

      });

    }

  },


  // ====================================================
  // RESIZE
  // ====================================================

  resize() {

    if (
      !this.canvas ||
      !this.context
    ) {

      return;

    }


    const rect =
      this.canvas.getBoundingClientRect();


    this.width =
      rect.width;


    this.height =
      rect.height;


    const dpr =
      Math.min(
        window.devicePixelRatio ||
        1,
        2
      );


    this.canvas.width =
      Math.round(
        this.width *
        dpr
      );


    this.canvas.height =
      Math.round(
        this.height *
        dpr
      );


    this.context.setTransform(
      dpr,
      0,
      0,
      dpr,
      0,
      0
    );

  },


  // ====================================================
  // EVENTS
  // ====================================================

  bindEvents() {

    window.addEventListener(
      "resize",
      () => {

        this.resize();

      }
    );


    /*
     * ESC permite cerrar el prototipo
     * sin tocar main.js.
     */

    window.addEventListener(
      "keydown",
      (
        event
      ) => {

        if (
          event.key ===
          "Escape"
        ) {

          this.destroy();

        }

      }
    );

  },


  // ====================================================
  // DRAW
  // ====================================================

  draw() {

    if (
      !this.canvas ||
      !this.context
    ) {

      return;

    }


    const ctx =
      this.context;


    const width =
      this.width;


    const height =
      this.height;


    const centerX =
      width /
      2;


    const centerY =
      height /
      2;


    /*
     * 10cm de diámetro.
     *
     * El canvas tiene exactamente
     * ese tamaño visual gracias al CSS.
     */

    const radius =
      Math.min(
        width,
        height
      ) *
      0.42;


    ctx.clearRect(
      0,
      0,
      width,
      height
    );


    // --------------------------------------------------
    // SUPERFICIE DE REFERENCIA
    // --------------------------------------------------

    ctx.beginPath();


    ctx.arc(
      centerX,
      centerY,
      radius,
      0,
      Math.PI *
      2
    );


    ctx.strokeStyle =
      this.guideColor;


    ctx.lineWidth =
      0.7;


    ctx.setLineDash([
      1.2,
      7
    ]);


    ctx.stroke();


    ctx.setLineDash(
      []
    );


    // --------------------------------------------------
    // PARTÍCULAS
    // --------------------------------------------------

    for (
      const particle
      of this.particles
    ) {

      const x =
        centerX +

        Math.cos(
          particle.angle
        ) *

        (
          radius +
          particle.radiusOffset
        );


      const y =
        centerY +

        Math.sin(
          particle.angle
        ) *

        (
          radius +
          particle.radiusOffset
        );


      /*
       * Diferencia mínima de tamaño
       * para crear sensación orgánica.
       */

      const size =
        0.45 +

        (
          particle.index %
          5
        ) *

        0.12;


      const opacity =
        0.24 +

        (
          (
            particle.index %
            11
          ) /
          11
        ) *

        0.55;


      ctx.beginPath();


      ctx.arc(
        x,
        y,
        size,
        0,
        Math.PI *
        2
      );


      ctx.fillStyle =
        `rgba(
          110,
          215,
          255,
          ${opacity.toFixed(2)}
        )`;


      ctx.fill();

    }

  },


  // ====================================================
  // ANIMATION
  // ====================================================

  animate() {

    this.draw();


    this.animationFrame =
      requestAnimationFrame(
        () => {

          this.animate();

        }
      );

  },


  // ====================================================
  // SHOW
  // ====================================================

  show() {

    if (
      this.container
    ) {

      this.container.style.display =
        "block";

    }

  },


  // ====================================================
  // HIDE
  // ====================================================

  hide() {

    if (
      this.container
    ) {

      this.container.style.display =
        "none";

    }

  },


  // ====================================================
  // DESTROY
  // ====================================================

  destroy() {

    if (
      this.animationFrame
    ) {

      cancelAnimationFrame(
        this.animationFrame
      );

      this.animationFrame =
        null;

    }


    if (
      this.container
    ) {

      this.container.remove();

    }


    const style =
      document.querySelector(
        "#temperature-standalone-style"
      );


    if (
      style
    ) {

      style.remove();

    }


    this.canvas =
      null;

    this.context =
      null;

    this.container =
      null;

  }

};


// ======================================================
// AUTO START
// ======================================================

TemperatureView.init();