(() => {
        const transitionParameter = "__voxelTransition";
        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
        const transitionDuration = 1250;

        function pageName(url) {
                const fileName = url.pathname.split("/").pop().replace(/\.html$/i, "");
                const names = {
                        index: "THE OVERWORLD",
                        nether: "THE NETHER",
                        version: "EDITIONS",
                        login: "THE WIKI"
                };
                return names[fileName] || fileName.replace(/[-_]/g, " ").toUpperCase();
        }

        function createCover(url, incoming = false) {
                const cover = document.createElement("div");
                cover.className = `page-transition-cover${incoming ? " is-incoming" : ""}`;
                cover.setAttribute("aria-hidden", "true");

                const wall = document.createElement("div");
                wall.className = "transition-wall";

                const title = document.createElement("p");
                title.className = "transition-title";
                title.textContent = `${incoming ? "MINED THROUGH TO" : "MINING TO"} ${pageName(url)}`;

                const targetBlock = document.createElement("div");
                targetBlock.className = "transition-target-block";

                const particles = document.createElement("div");
                particles.className = "transition-particles";
                for (let particle = 0; particle < 8; particle += 1) {
                        particles.appendChild(document.createElement("i"));
                }

                const steve = document.createElement("div");
                steve.className = "transition-steve";
                steve.innerHTML = `<svg viewBox="0 0 128 144" role="presentation" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges">
                        <rect x="30" y="132" width="68" height="8" fill="#172019" opacity=".55"/>
                        <rect x="43" y="22" width="35" height="35" fill="#bd815e"/>
                        <rect x="40" y="17" width="39" height="10" fill="#3a2a20"/>
                        <rect x="39" y="24" width="8" height="27" fill="#3a2a20"/>
                        <rect x="48" y="35" width="7" height="6" fill="#39281f"/>
                        <rect x="67" y="35" width="7" height="6" fill="#39281f"/>
                        <rect x="58" y="44" width="12" height="5" fill="#87553f"/>
                        <rect x="39" y="59" width="43" height="34" fill="#28739a"/>
                        <rect x="34" y="61" width="12" height="32" fill="#bd815e"/>
                        <rect x="77" y="60" width="14" height="15" fill="#28739a"/>
                        <rect x="86" y="48" width="12" height="17" fill="#bd815e"/>
                        <rect x="93" y="42" width="11" height="11" fill="#bd815e"/>
                        <rect x="43" y="91" width="36" height="20" fill="#49387a"/>
                        <rect x="43" y="108" width="15" height="25" fill="#49387a"/>
                        <rect x="64" y="108" width="15" height="25" fill="#49387a"/>
                        <rect x="40" y="129" width="18" height="8" fill="#49372b"/>
                        <rect x="64" y="129" width="18" height="8" fill="#49372b"/>
                        <g class="transition-pickaxe">
                                <path d="M98 48 L109 16" stroke="#704b2d" stroke-width="7"/>
                                <path d="M101 20 L103 9 L117 5 L121 10 L113 18 L106 16 L105 25 Z" fill="#b9c9c8" stroke="#4b5553" stroke-width="2"/>
                                <path d="M101 20 L103 9 L117 5" fill="none" stroke="#e1e9e4" stroke-width="2"/>
                        </g>
                </svg>`;

                cover.append(wall, title, targetBlock, particles, steve);
                if (!incoming) {
                        const reaction = document.createElement("div");
                        reaction.className = "transition-meme";
                        reaction.innerHTML = `<span class="transition-meme-name">ISHOWSPEED</span>
                                <svg viewBox="0 0 96 96" role="presentation" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges">
                                        <path d="M18 29 L23 14 L34 9 L39 4 L59 5 L67 11 L78 14 L82 28 L88 36 L83 53 L78 59 L75 76 L63 84 L34 83 L21 74 L18 58 L11 48 L13 35 Z" fill="#171515"/>
                                        <path d="M23 31 L29 19 L40 16 L59 16 L70 21 L77 33 L75 58 L67 71 L56 77 L38 75 L27 67 L21 53 Z" fill="#a95f3c"/>
                                        <path d="M25 35 L34 29 L43 33 L42 39 L34 38 L27 42 Z M55 33 L64 29 L73 35 L72 42 L64 38 L56 39 Z" fill="#fff1dc"/>
                                        <path d="M34 34 L40 34 L40 40 L34 40 Z M63 34 L69 34 L69 40 L63 40 Z" fill="#211b19"/>
                                        <path d="M44 43 L52 43 L53 52 L49 56 L43 52 Z" fill="#86482f"/>
                                        <path d="M34 56 L42 58 L48 61 L55 58 L66 56 L64 66 L56 72 L43 71 L35 66 Z" fill="#4d1716"/>
                                        <path d="M39 59 L61 59 L60 64 L42 65 Z" fill="#fff5e8"/>
                                        <path d="M16 23 L22 13 L34 8 L36 14 L29 20 L24 31 Z M60 10 L71 14 L80 25 L76 32 L69 23 L59 19 Z" fill="#171515"/>
                                        <path d="M11 30 L17 30 L19 49 L13 49 Z M79 29 L85 29 L85 48 L79 48 Z" fill="#292929"/>
                                </svg>
                                <span class="transition-meme-shout">W!</span>`;
                        cover.appendChild(reaction);
                }
                document.documentElement.appendChild(cover);
                cover.addEventListener("animationend", event => {
                        if (event.target === cover) cover.remove();
                }, { once: true });
                window.setTimeout(() => cover.remove(), transitionDuration + 180);
                return cover;
        }

        const incomingUrl = new URL(window.location.href);
        if (incomingUrl.searchParams.has(transitionParameter)) {
                incomingUrl.searchParams.delete(transitionParameter);
                try {
                        window.history.replaceState(null, "", incomingUrl.href);
                } catch {
                        // Keep the transition even if this browser disallows URL cleanup.
                }
                if (!reducedMotion.matches) createCover(incomingUrl, true);
        }

        document.addEventListener("click", event => {
                if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || reducedMotion.matches) return;

                const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
                if (!link || link.hasAttribute("download") || (link.target && link.target !== "_self")) return;

                const destination = new URL(link.href, window.location.href);
                if (destination.protocol !== window.location.protocol || destination.host !== window.location.host || destination.pathname === window.location.pathname) return;

                event.preventDefault();
                destination.searchParams.set(transitionParameter, "1");
                createCover(destination);
                window.setTimeout(() => window.location.assign(destination.href), transitionDuration);
        });

        window.addEventListener("pageshow", event => {
                if (!event.persisted) return;
                document.querySelectorAll(".page-transition-cover").forEach(cover => cover.remove());
                document.documentElement.classList.remove("page-transition-leaving");
                if (!reducedMotion.matches) createCover(new URL(window.location.href), true);
        });

        function createMusicControl() {
                const player = document.createElement("div");
                player.className = "funk-music-player";

                const button = document.createElement("button");
                button.className = "funk-music-control";
                button.type = "button";
                button.setAttribute("aria-pressed", "false");

                const dancer = document.createElement("span");
                dancer.className = "funk-dancer";
                dancer.setAttribute("aria-hidden", "true");
                dancer.innerHTML = `<svg viewBox="0 0 92 64" role="presentation" xmlns="http://www.w3.org/2000/svg">
                        <circle class="dancer-head" cx="46" cy="11" r="6" />
                        <path class="dancer-body" d="M46 18 L46 36" />
                        <path class="dancer-arm dancer-arm-left" d="M46 23 L32 17 L24 24" />
                        <path class="dancer-arm dancer-arm-right" d="M46 23 L60 16 L69 22" />
                        <path class="dancer-leg dancer-leg-left" d="M46 36 L35 47 L27 51" />
                        <path class="dancer-leg dancer-leg-right" d="M46 36 L57 46 L66 42" />
                </svg>`;

                const label = document.createElement("span");
                label.className = "funk-music-label";
                label.textContent = "♫ Play funk";
                button.append(dancer, label);

                const audio = document.createElement("audio");
                audio.src = "https://upload.wikimedia.org/wikipedia/commons/7/7c/Funkorama_%28MacLeod%2C_Kevin%29_%28ISRC_USUAN1100474%29.oga";
                audio.loop = true;
                audio.preload = "none";
                audio.volume = 0.45;

                const credit = document.createElement("p");
                credit.className = "funk-music-credit";
                credit.setAttribute("aria-label", "Music attribution");
                credit.innerHTML = '<a href="https://commons.wikimedia.org/wiki/File:Funkorama_(MacLeod,_Kevin)_(ISRC_USUAN1100474).oga" target="_blank" rel="noopener noreferrer">Funkorama</a> by Kevin MacLeod · <a href="https://creativecommons.org/licenses/by/3.0/us/" target="_blank" rel="noopener noreferrer">CC BY 3.0 US</a>';

                player.append(button, audio, credit);
                document.body.appendChild(player);

                button.addEventListener("click", async () => {
                        if (!audio.paused) {
                                audio.pause();
                                audio.currentTime = 0;
                                player.classList.remove("is-playing");
                                button.setAttribute("aria-pressed", "false");
                                label.textContent = "♫ Play funk";
                                return;
                        }

                        try {
                                await audio.play();
                                player.classList.add("is-playing");
                                button.setAttribute("aria-pressed", "true");
                                label.textContent = "♫ Pause funk";
                        } catch {
                                player.classList.remove("is-playing");
                                button.setAttribute("aria-pressed", "false");
                                label.textContent = "♫ Try again";
                        }
                });

                audio.addEventListener("error", () => {
                        player.classList.remove("is-playing");
                        button.disabled = true;
                        label.textContent = "Music unavailable";
                });
        }

        if (document.readyState === "loading") {
                document.addEventListener("DOMContentLoaded", createMusicControl, { once: true });
        } else {
                createMusicControl();
        }
})();