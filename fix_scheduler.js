const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const schedulerCode = `
  // Client-side Mock Scheduler
  useEffect(() => {
    const interval = setInterval(() => {
      setPosts(currentPosts => {
        const now = new Date();
        const updatedPosts = [...currentPosts];
        let changed = false;
        
        updatedPosts.forEach(post => {
          if (post.status === 'scheduled' && post.scheduledDate) {
            const scheduled = new Date(post.scheduledDate);
            if (scheduled <= now) {
              post.status = 'published';
              apiUpdatePostStatus(post.id, 'published');
              changed = true;
            }
          }
        });
        
        return changed ? updatedPosts : currentPosts;
      });
    }, 10000); // Check every 10 seconds for demo purposes
    return () => clearInterval(interval);
  }, []);
`;

// insert after the loadData useEffect
code = code.replace(
  /  \}, \[\]\);\n\n  \/\/ Save Brand Kit/s,
  `  }, []);\n\n${schedulerCode}\n  // Save Brand Kit`
);

fs.writeFileSync('src/App.tsx', code);
