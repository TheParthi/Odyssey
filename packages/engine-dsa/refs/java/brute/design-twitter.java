import java.util.*;

class Solution {
    public int[][] solve(Op[] ops) {
        List<int[]> posts = new ArrayList<>();
        Map<Integer, Set<Integer>> follows = new HashMap<>();
        List<int[]> feeds = new ArrayList<>();
        for (Op o : ops) {
            int a = o.a1, b = o.a2;
            follows.computeIfAbsent(a, x -> new HashSet<>());
            if (o.op.equals("post")) {
                posts.add(new int[] { a, b, posts.size() });
            } else if (o.op.equals("follow")) {
                follows.get(a).add(b);
            } else if (o.op.equals("unfollow")) {
                follows.get(a).remove(b);
            } else {
                List<int[]> mine = new ArrayList<>();
                for (int[] p : posts) if (p[0] == a || follows.get(a).contains(p[0])) mine.add(p);
                mine.sort((p, q) -> Integer.compare(q[2], p[2]));
                int cnt = Math.min(10, mine.size());
                int[] feed = new int[cnt];
                for (int i = 0; i < cnt; i++) feed[i] = mine.get(i)[1];
                feeds.add(feed);
            }
        }
        return feeds.toArray(new int[0][]);
    }
}
