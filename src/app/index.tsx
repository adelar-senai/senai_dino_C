import { ThemedView } from "@/components/themed-view";
import { useRef, useState, useEffect } from "react";
import { StyleSheet, View, Animated, Image, Pressable } from "react-native";

const GAME_WIDTH = 800;
const GAME_HEIGHT = 300;
const GROUND = 40; // altura do chão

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
}

export default function DinoScreen() {
  const pulo = useRef(new Animated.Value(0)).current;
  const estaPulando = useRef(false);
  const obstaculo = useRef(new Animated.Value(GAME_WIDTH)).current;
  const [gameOver, setGameOver] = useState(false);
  const puloAtual = useRef(0);
  const obstaculoAtual = useRef(GAME_WIDTH);
  const animacaoObstaculo = useRef<Animated.CompositeAnimation | null>(null);

  const iniciarPulo = () => {
    if (estaPulando.current || gameOver) return;
    estaPulando.current = true;

    Animated.sequence([
      Animated.timing(pulo, {
        toValue: -110,
        duration: 350,
        useNativeDriver: true,
      }),
      Animated.timing(pulo, {
        toValue: 0,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) {
        estaPulando.current = false;
      }
    });
  };

  useEffect(() => {
    const animacao = Animated.loop(
      Animated.sequence([
        Animated.timing(obstaculo, {
          toValue: -120,
          duration: 3700,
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
  }, []);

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
        <Image
          source={require("@/assets/images/cenario do jogo.png")}
          style={{
            width: 850,
            right: 40,
            height: 320,
          }}
        />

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
      </Pressable>
    </ThemedView>
  );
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
    overflow: "hidden", // cacto some ao sair da área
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
    backgroundColor: "blue",
  },
  cactus: {
    position: "absolute",
    bottom: GROUND,
    left: 0,
    width: 45,
    height: 38,
    backgroundColor: "green",
  },
});
