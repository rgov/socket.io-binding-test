import { nextTick } from 'node:process';
import { afterEach, expect, test } from "vitest";
import { toSocketIo } from "@mswjs/socket.io-binding";
import { initInterceptor, getInterceptor, resetInterceptor } from "./ws-interceptor";

// This must be called in the setup.js file, it doesn't work here
if (false) {
  initInterceptor();
}

const interceptor = getInterceptor();

// Finally, import the modules under test
import React, { useEffect } from "react";
import { cleanup, render } from "@testing-library/react";
import socketIOClient from "socket.io-client";


afterEach(() => {
  // Unmount React trees created with render()
  cleanup();

  // Reset the WebSocket interceptor
  resetInterceptor();
});


// Test component that connects to a Socket.IO server
function Socket({ onMessage, transports }) {
  useEffect(() => {
    const socket = socketIOClient("http://localhost/", { transports });

    socket.on("connect", () => {
      socket.emit("hello");
    });

    socket.on("message", (...args) => {
      onMessage?.(args);
    });

    return () => {
      socket.close();
    };
  }, [onMessage, transports]);

  return null;
}


test("it doesn't matter which transport you use", async () => {
  const connected = new Promise((resolve) => {
    interceptor.on("connection", () => {
      resolve(true);
    });
  });

  render(<Socket />);

  await expect(connected).resolves.toBe(true);
});


test("intercepting websocket connections works", async () => {
  const connected = new Promise((resolve) => {
    interceptor.on("connection", () => {
      console.log("WebSocket connection established");
      resolve(true);
    });
  });

  render(<Socket transports={["websocket"]} />);

  await expect(connected).resolves.toBe(true);
});


test("mock receives events emitted by client", async () => {
  let io = null;
  let gotMessage = null;

  const connected = new Promise((resolve) => {
    interceptor.on("connection", (connection) => {
      io = toSocketIo(connection);

      gotMessage = new Promise((resolve) => {
        io.client.on("hello", (event) => {
          resolve(true);
        });
      });

      resolve(true);
    });
  });

  render(<Socket onMessage={() => counter++} transports={["websocket"]} />);

  await expect(connected).resolves.toBe(true);
  await expect(gotMessage).resolves.toBe(true);
});


test("emitting event to client fires event handler immediately", async () => {
  let io = null;
  let counter = 0;

  const connected = new Promise((resolve) => {
    interceptor.on("connection", (connection) => {
      io = toSocketIo(connection);
      resolve(true);
    });
  });

  render(<Socket onMessage={() => counter++} transports={["websocket"]} />);

  await expect(connected).resolves.toBe(true);
  io.client.emit("message", "hello");

  expect(counter).toBe(1);
});


test("emitting event to client fires event handler on next tick", async () => {
  let io = null;
  let counter = 0;

  const connected = new Promise((resolve) => {
    interceptor.on("connection", (connection) => {
      console.log("WebSocket connection established");
      io = toSocketIo(connection);
      resolve(true);
    });
  });

  render(<Socket onMessage={() => counter++} transports={["websocket"]} />);

  await expect(connected).resolves.toBe(true);
  io.client.emit("message", "hello");

  expect(counter).not.toEqual(1);
  await new Promise(nextTick);  // deprecated but queueMicrotask doesn't work
  expect(counter).toEqual(1);
});
