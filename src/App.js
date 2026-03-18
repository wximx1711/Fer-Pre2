import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import './App.css';

const NEWS_URL = 'https://jsonplaceholder.typicode.com/posts?_limit=5';
const CRUD_URL = 'https://jsonplaceholder.typicode.com/posts';
const CACHE_KEY = 'newsCache_v1';
const CACHE_TIME_KEY = 'newsCacheTime_v1';

function legacyCheckUser(username, callback) {
  setTimeout(() => {
    if (!username) {
      callback(new Error('Username is required'));
      return;
    }

    const isValid = username.toLowerCase() === 'admin';
    callback(null, isValid);
  }, 600);
}

function checkUserPromise(username) {
  return new Promise((resolve, reject) => {
    legacyCheckUser(username, (error, isValid) => {
      if (error) {
        reject(error);
        return;
      }
      resolve(isValid);
    });
  });
}

function App() {
  const [newsStatus, setNewsStatus] = useState('idle');
  const [newsError, setNewsError] = useState('');
  const [newsItems, setNewsItems] = useState([]);
  const [cachedAt, setCachedAt] = useState('');

  const [username, setUsername] = useState('admin');
  const [promiseResult, setPromiseResult] = useState('');
  const [promiseError, setPromiseError] = useState('');

  const [axiosStatus, setAxiosStatus] = useState('idle');
  const [axiosError, setAxiosError] = useState('');
  const [posts, setPosts] = useState([]);
  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');

  useEffect(() => {
    const cached = localStorage.getItem(CACHE_KEY);
    const cachedTime = localStorage.getItem(CACHE_TIME_KEY);
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        setNewsItems(parsed);
        if (cachedTime) {
          setCachedAt(cachedTime);
        }
      } catch (error) {
        localStorage.removeItem(CACHE_KEY);
        localStorage.removeItem(CACHE_TIME_KEY);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function loadNews() {
      setNewsStatus('loading');
      setNewsError('');
      try {
        const response = await fetch(NEWS_URL, { signal: controller.signal });
        if (!response.ok) {
          throw new Error(`Request failed with ${response.status}`);
        }
        const data = await response.json();
        setNewsItems(data);
        const now = new Date().toLocaleString();
        setCachedAt(now);
        localStorage.setItem(CACHE_KEY, JSON.stringify(data));
        localStorage.setItem(CACHE_TIME_KEY, now);
        setNewsStatus('success');
      } catch (error) {
        if (error.name === 'AbortError') {
          return;
        }
        setNewsError(error.message || 'Failed to fetch news.');
        setNewsStatus('error');
      }
    }

    loadNews();

    return () => {
      controller.abort();
    };
  }, []);

  const promiseExampleCode = useMemo(
    () => `// Callback version
function legacyCheckUser(username, callback) {
  setTimeout(() => {
    if (!username) {
      callback(new Error('Username is required'));
      return;
    }
    const isValid = username.toLowerCase() === 'admin';
    callback(null, isValid);
  }, 600);
}

// Promise version
function checkUserPromise(username) {
  return new Promise((resolve, reject) => {
    legacyCheckUser(username, (error, isValid) => {
      if (error) reject(error);
      else resolve(isValid);
    });
  });
}

checkUserPromise('admin')
  .then((isValid) => console.log('Valid?', isValid))
  .catch((error) => console.error(error));`,
    []
  );

  const asyncAwaitCode = useMemo(
    () => `async function loadNews() {
  try {
    const response = await fetch('${NEWS_URL}');
    if (!response.ok) throw new Error('Bad status');
    const data = await response.json();
    // store in state + localStorage
  } catch (error) {
    console.error(error);
  }
}`,
    []
  );

  async function runPromiseExample() {
    setPromiseResult('');
    setPromiseError('');
    try {
      const isValid = await checkUserPromise(username);
      setPromiseResult(isValid ? 'User is valid' : 'User is NOT valid');
    } catch (error) {
      setPromiseError(error.message || 'Something went wrong');
    }
  }

  async function loadPosts() {
    setAxiosStatus('loading');
    setAxiosError('');
    try {
      const response = await axios.get(`${CRUD_URL}?_limit=4`);
      setPosts(response.data);
      setAxiosStatus('success');
    } catch (error) {
      setAxiosError(error.message || 'Failed to load posts');
      setAxiosStatus('error');
    }
  }

  async function createPost() {
    if (!newTitle.trim()) return;
    setAxiosStatus('loading');
    setAxiosError('');
    try {
      const response = await axios.post(CRUD_URL, {
        title: newTitle,
        body: newBody,
        userId: 1,
      });
      setPosts((prev) => [response.data, ...prev]);
      setNewTitle('');
      setNewBody('');
      setAxiosStatus('success');
    } catch (error) {
      setAxiosError(error.message || 'Failed to create post');
      setAxiosStatus('error');
    }
  }

  async function updatePost(postId) {
    const target = posts.find((post) => post.id === postId);
    if (!target) return;
    setAxiosStatus('loading');
    setAxiosError('');
    try {
      const response = await axios.put(`${CRUD_URL}/${postId}`, {
        ...target,
        title: `${target.title} (updated)`,
      });
      setPosts((prev) =>
        prev.map((post) => (post.id === postId ? response.data : post))
      );
      setAxiosStatus('success');
    } catch (error) {
      setAxiosError(error.message || 'Failed to update post');
      setAxiosStatus('error');
    }
  }

  async function deletePost(postId) {
    setAxiosStatus('loading');
    setAxiosError('');
    try {
      await axios.delete(`${CRUD_URL}/${postId}`);
      setPosts((prev) => prev.filter((post) => post.id !== postId));
      setAxiosStatus('success');
    } catch (error) {
      setAxiosError(error.message || 'Failed to delete post');
      setAxiosStatus('error');
    }
  }

  return (
    <div className="app">
      <header className="hero">
        <div>
          <p className="eyebrow">React Data Fetch + Store</p>
          <h1>Fetching, Promises, Async/Await, and Axios CRUD</h1>
          <p className="subhead">
            This mini project shows when to fetch data, how to store it safely,
            and how to evolve callback-based code into Promise and async/await
            patterns.
          </p>
        </div>
      </header>

      <section className="card">
        <h2>When to Fetch vs Store</h2>
        <div className="grid">
          <div>
            <h3>Fetch (Get Fresh Data)</h3>
            <ul>
              <li>When the data changes frequently (news, stock prices).</li>
              <li>When the data depends on the current user or filters.</li>
              <li>When you need the newest server state.</li>
            </ul>
          </div>
          <div>
            <h3>Store (Cache or Persist)</h3>
            <ul>
              <li>When you need offline access or fast reloads.</li>
              <li>When you want to keep the last-known-good response.</li>
              <li>When the data is expensive to fetch often.</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="card">
        <h2>Promise States</h2>
        <div className="pill-row">
          <span className="pill">Pending</span>
          <span className="pill">Fulfilled</span>
          <span className="pill">Rejected</span>
        </div>
        <p className="hint">
          Promises let you chain asynchronous steps with <code>.then()</code> and
          <code>.catch()</code>, avoiding callback hell and allowing immediate
          resolve or reject.
        </p>
      </section>

      <section className="card">
        <h2>Convert Callback to Promise</h2>
        <p>
          Type a username and run the Promise-based function. The original
          callback is wrapped in a Promise for better readability.
        </p>
        <div className="row">
          <input
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            placeholder="Try admin or guest"
          />
          <button type="button" onClick={runPromiseExample}>
            Run Promise
          </button>
        </div>
        {promiseResult && <p className="success">{promiseResult}</p>}
        {promiseError && <p className="error">{promiseError}</p>}
        <pre className="code-block">
          <code>{promiseExampleCode}</code>
        </pre>
      </section>

      <section className="card">
        <h2>Fetch API Demo (useEffect + async/await)</h2>
        <p>
          We fetch data when the component mounts. The response is stored in
          state and cached in localStorage for fast reloads.
        </p>
        <pre className="code-block">
          <code>{asyncAwaitCode}</code>
        </pre>
        <div className="status">
          <span>Status: {newsStatus}</span>
          {cachedAt && <span>Cached at: {cachedAt}</span>}
        </div>
        {newsError && <p className="error">{newsError}</p>}
        <ul className="list">
          {newsItems.map((item) => (
            <li key={item.id}>
              <strong>{item.title}</strong>
              <p>{item.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h2>Axios CRUD (GET, POST, PUT, DELETE)</h2>
        <p>
          Axios simplifies HTTP requests with a clean API and automatic JSON
          handling.
        </p>
        <div className="row">
          <button type="button" onClick={loadPosts}>
            GET Posts
          </button>
          <span className="status">Status: {axiosStatus}</span>
        </div>
        {axiosError && <p className="error">{axiosError}</p>}

        <div className="form">
          <input
            value={newTitle}
            onChange={(event) => setNewTitle(event.target.value)}
            placeholder="New post title"
          />
          <textarea
            value={newBody}
            onChange={(event) => setNewBody(event.target.value)}
            placeholder="New post body"
          />
          <button type="button" onClick={createPost}>
            POST Create
          </button>
        </div>

        <ul className="list">
          {posts.map((post) => (
            <li key={post.id}>
              <strong>{post.title}</strong>
              <p>{post.body}</p>
              <div className="row">
                <button type="button" onClick={() => updatePost(post.id)}>
                  PUT Update
                </button>
                <button type="button" onClick={() => deletePost(post.id)}>
                  DELETE Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export default App;
