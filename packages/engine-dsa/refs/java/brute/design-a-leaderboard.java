import java.util.*;

class BruteLeaderboard {
    private final Map<Integer, Integer> score = new HashMap<>();

    void addScore(int playerId, int s) { score.merge(playerId, s, Integer::sum); }

    int top(int K) {
        List<Integer> all = new ArrayList<>(score.values());
        all.sort(Comparator.reverseOrder());
        int sum = 0;
        for (int t = 0; t < K; t++) sum += all.get(t);
        return sum;
    }

    void reset(int playerId) { score.remove(playerId); }
}

class Solution {
    public Integer[] solve(Op[] ops) {
        BruteLeaderboard board = new BruteLeaderboard();
        Integer[] out = new Integer[ops.length];
        for (int i = 0; i < ops.length; i++) {
            Op o = ops[i];
            if (o.op.equals("add")) { board.addScore(o.a1, o.a2); out[i] = null; }
            else if (o.op.equals("top")) { out[i] = board.top(o.a1); }
            else { board.reset(o.a1); out[i] = null; }
        }
        return out;
    }
}
