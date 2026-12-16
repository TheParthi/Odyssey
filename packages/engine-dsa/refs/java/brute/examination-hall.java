import java.util.*;

class ExamRoom {
    private final int n;
    private final List<Integer> taken = new ArrayList<>();

    ExamRoom(int n) {
        this.n = n;
    }

    int seat() {
        int best = 0;
        long bestDist = -1;
        for (int c = 0; c < n; c++) {
            long d = Long.MAX_VALUE;
            for (int q : taken) d = Math.min(d, Math.abs((long) c - q));
            if (d > bestDist) {
                best = c;
                bestDist = d;
            }
        }
        taken.add(best);
        return best;
    }

    void leave(int p) {
        taken.removeIf(q -> q == p);
    }
}

class Solution {
    public int[] solve(int n, Op[] ops) {
        ExamRoom room = new ExamRoom(n);
        List<Integer> out = new ArrayList<>();
        for (Op o : ops) {
            if (o.op.equals("leave")) room.leave(o.a1);
            else out.add(room.seat());
        }
        int[] r = new int[out.size()];
        for (int i = 0; i < r.length; i++) r[i] = out.get(i);
        return r;
    }
}
