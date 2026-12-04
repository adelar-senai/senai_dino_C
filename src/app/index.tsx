import { ThemedView } from "@/components/themed-view";
import { useRef, useState, useEffect } from "react";
import {
  StyleSheet,
  View,
  Animated,
  Image,
  Pressable,
  Easing,
  Platform,
  Text,
} from "react-native";
import { useAudioPlayer } from "expo-audio";

const cenario = require("@/assets/images/cenario do jogo.png");
const imagemGameOver = require("@/assets/images/game-over.png");
const musicaFundo = require("@/assets/sounds/03_Great_Fairys_Harp_Theme.mp3");
const somGameOver = require("@/assets/sounds/73_Game_Over.mp3");

const GAME_WIDTH = 800;
const GAME_HEIGHT = 300;
const GROUND = 40;

const CENARIO_H = 320;
const CENARIO_W = 960;

const GAME_OVER_W = 280;
const GAME_OVER_H = 131;

const VELOCIDADE = (GAME_WIDTH + 120) / 3700;

type hitbox = {
  x: number;
  y: number;
  width: number;
  height: number;
};

function detectarColisao(a: hitbox, b: hitbox) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
  /*   A está totalmente à direita de B
A está totalmente à esquerda de B
A está totalmente embaixo de B
A está totalmente em cima de B */
}

function Jogo() {
  const pulo = useRef(new Animated.Value(0)).current;
  const estaPulando = useRef(false);
  const obstaculo = useRef(new Animated.Value(GAME_WIDTH)).current;
  const [gameOver, setGameOver] = useState(false);
  const [jogando, setJogando] = useState(false);
  const puloAtual = useRef(0);
  const obstaculoAtual = useRef(GAME_WIDTH);
  const animacaoObstaculo = useRef<Animated.CompositeAnimation | null>(null);
  const cenarioX = useRef(new Animated.Value(0)).current;
  const musica = useAudioPlayer(musicaFundo);
  const somMorte = useAudioPlayer(somGameOver);

  useEffect(() => {
    if (!jogando || gameOver) return;

    const passada = () => {
      cenarioX.setValue(0);

      Animated.timing(cenarioX, {
        toValue: -958,
        duration: 958 / VELOCIDADE,
        easing: Easing.linear,
        useNativeDriver: Platform.OS !== "web",
      }).start(({ finished }) => {
        if (finished) passada();
      });
    };

    passada();

    return () => {
      cenarioX.stopAnimation();
    };
  }, [jogando, gameOver]);

  const iniciarPulo = () => {
    if (estaPulando.current || gameOver) return;
    estaPulando.current = true;
    setJogando(true);

    Animated.sequence([
      Animated.timing(pulo, {
        toValue: -130,
        duration: 450,
        useNativeDriver: true,
      }),
      Animated.timing(pulo, {
        toValue: 0,
        duration: 450,
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) {
        estaPulando.current = false;
      }
    });
  };

  const reiniciar = () => {
    pulo.setValue(0);
    puloAtual.current = 0;
    estaPulando.current = false;

    obstaculo.setValue(GAME_WIDTH);
    obstaculoAtual.current = GAME_WIDTH;

    musica.seekTo(0);
    somMorte.pause();
    somMorte.seekTo(0);

    setGameOver(false);
  };

  useEffect(() => {
    if (!jogando || gameOver) return;

    const animacao = Animated.loop(
      Animated.sequence([
        Animated.timing(obstaculo, {
          toValue: -120,
          duration: 3700,
          easing: Easing.linear,
          useNativeDriver: true,
        }),

        Animated.timing(obstaculo, {
          toValue: GAME_WIDTH,
          duration: 0,
          useNativeDriver: true,
        }),
      ]),
    );
    animacaoObstaculo.current = animacao;
    animacao.start();

    return () => animacao.stop();
  }, [jogando, gameOver]);

  useEffect(() => {
    if (!jogando || gameOver) return;

    musica.loop = true;
    musica.play();
  }, [jogando, gameOver]);

  useEffect(() => {
    if (!gameOver) return;

    musica.pause();
    somMorte.play();
  }, [gameOver]);

  useEffect(() => {
    if (gameOver) return;

    const listenerPulo = pulo.addListener(({ value }) => {
      puloAtual.current = value;
    });

    const listenerObstaculo = obstaculo.addListener(({ value }) => {
      obstaculoAtual.current = value;
    });

    let frameId: number;

    function verificarColisao() {
      const dino: hitbox = {
        x: 40,
        y: GAME_HEIGHT - GROUND - 48 + puloAtual.current,
        width: 44,
        height: 48,
      };

      const galinha: hitbox = {
        x: obstaculoAtual.current,
        y: GAME_HEIGHT - GROUND - 45,
        width: 50,
        height: 45,
      };

      if (detectarColisao(dino, galinha)) {
        setGameOver(true);
        estaPulando.current = false;

        animacaoObstaculo.current?.stop();
        obstaculo.stopAnimation();
        pulo.stopAnimation();
        return;
      }
      frameId = requestAnimationFrame(verificarColisao);
    }
    frameId = requestAnimationFrame(verificarColisao);

    return () => {
      cancelAnimationFrame(frameId);
      pulo.removeListener(listenerPulo);

      obstaculo.removeListener(listenerObstaculo);
    };
  }, [gameOver]);

  return (
    <ThemedView style={styles.container}>
      <Pressable onPressIn={iniciarPulo} style={styles.game}>
        {[0, 1].map((i) => (
          <Animated.Image
            key={i}
            source={cenario}
            resizeMode="stretch"
            style={{
              position: "absolute",
              top: 0,
              left: i * 958,
              width: CENARIO_W,
              height: CENARIO_H,
              transform: [{ translateX: cenarioX }],
            }}
          />
        ))}

        <Animated.View
          style={[
            styles.dino,
            {
              transform: [{ translateY: pulo }],
            },
          ]}
        >
          <Image
            source={require("@/assets/images/lin-correndo.png")}
            style={{
              width: 115,
              right: 37,
              height: 90,
              bottom: 27,
              resizeMode: "contain",
            }}
          />
        </Animated.View>

        <Animated.View
          style={[
            styles.cactus,
            {
              transform: [{ translateX: obstaculo }],
            },
          ]}
        >
          <Image
            source={require("@/assets/images/galinha-barreira.png")}
            style={{
              width: 115,
              right: 33,
              bottom: 8,
              height: 50,
              resizeMode: "contain",
            }}
          />
        </Animated.View>

        {gameOver && (
          <View style={styles.gameOverBox}>
            {/* NOVO: imagem no lugar do texto "GAME OVER" */}
            <Image
              source={imagemGameOver}
              accessibilityLabel="Game Over"
              style={styles.gameOverImagem}
            />

            <Pressable
              onPress={reiniciar}
              style={({ pressed }) => [
                styles.botaoBorda,
                pressed && styles.botaoApertado,
              ]}
            >
              <View style={styles.botaoContorno}>
                <View style={styles.botaoMiolo}>
                  <View style={styles.botaoMetadeCima} />
                  <View style={styles.botaoMetadeBaixo} />
                  <Text style={styles.botaoTexto}>REINICIAR</Text>
                </View>
              </View>
            </Pressable>
          </View>
        )}
      </Pressable>
    </ThemedView>
  );
}

export default function DinoScreen() {
  const [noNavegador, setNoNavegador] = useState(false);

  useEffect(() => {
    setNoNavegador(true);
  }, []);

  if (!noNavegador) return null;

  return <Jogo />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#302e2e",
  },
  game: {
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    position: "relative", // referência para os filhos absolutos
    overflow: "hidden", // tudo que sai da área some
    backgroundColor: "#f7f7f7",
    borderWidth: 4,
    borderColor: "#09d6fa",
    borderRadius: 8,
  },

  dino: {
    position: "absolute",
    bottom: GROUND, // em cima do chão
    left: 40,
    width: 44,
    height: 48,
    backgroundColor: "transparent",
  },
  cactus: {
    position: "absolute",
    bottom: GROUND,
    left: 0,
    width: 45,
    height: 38,
    backgroundColor: "transparent",
  },

  gameOverBox: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.55)",
  },
  gameOverImagem: {
    width: GAME_OVER_W,
    height: GAME_OVER_H,
    resizeMode: "contain",
    marginBottom: 12,
  },
  botaoBorda: {
    backgroundColor: "#2a0008",
    paddingTop: 4,
    paddingHorizontal: 4,
    paddingBottom: 8,
  },
  // Quando apertado, o botão "afunda" 3 pixels
  botaoApertado: {
    transform: [{ translateY: 3 }],
    opacity: 0.9,
  },
  // Camada 2: contorno vermelho
  botaoContorno: {
    backgroundColor: "#d4140a",
    padding: 3,
  },
  botaoMiolo: {
    width: 190,
    height: 46,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  botaoMetadeCima: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: "50%",
    backgroundColor: "#ffc800",
    borderTopWidth: 3,
    borderTopColor: "#ffe680",
  },
  botaoMetadeBaixo: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: "50%",
    backgroundColor: "#f03a00",
    borderTopWidth: 4,
    borderTopColor: "#ff8c00",
  },
  botaoTexto: {
    color: "#3a0008",
    fontSize: 22,
    fontWeight: "900",
    letterSpacing: 3,
    fontFamily: Platform.select({
      web: '"Courier New", monospace',
      default: "monospace",
    }),
    textShadowColor: "#ffe680",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 0,
  },
});
