import java.util.*;

class Solution {
    public int[][] solve(Op[] ops) {
        Map<Integer, List<int[]>> tweets = new HashMap<>();
        Map<Integer, LinkedHashSet<Integer>> follows = new HashMap<>();
        List<int[]> feeds = new ArrayList<>();
        int time = 0;
        for (Op o : ops) {
            int a = o.a1, b = o.a2;
            follows.computeIfAbsent(a, x -> new LinkedHashSet<>());
            if (o.op.equals("post")) {
                tweets.computeIfAbsent(a, x -> new ArrayList<>()).add(new int[]{time++, b});
            } else if (o.op.equals("follow")) {
                follows.get(a).add(b);
            } else if (o.op.equals("unfollow")) {
                follows.get(a).remove(b);
            } else {
                // heap entries: {time, user, index}, newest first
                PriorityQueue<int[]> heap = new PriorityQueue<>((x, y) -> Integer.compare(y[0], x[0]));
                List<Integer> users = new ArrayList<>();
                users.add(a);
                users.addAll(follows.get(a));
                for (int u : users) {
                    List<int[]> list = tweets.getOrDefault(u, Collections.emptyList());
                    if (!list.isEmpty()) heap.add(new int[]{list.get(list.size() - 1)[0], u, list.size() - 1});
                }
                List<Integer> feed = new ArrayList<>();
                while (!heap.isEmpty() && feed.size() < 10) {
                    int[] top = heap.poll();
                    List<int[]> list = tweets.get(top[1]);
                    int k = top[2];
                    feed.add(list.get(k)[1]);
                    if (k > 0) heap.add(new int[]{list.get(k - 1)[0], top[1], k - 1});
                }
                feeds.add(feed.stream().mapToInt(Integer::intValue).toArray());
            }
        }
        return feeds.toArray(new int[0][]);
    }
}
