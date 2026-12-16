import java.util.*;

class SnapshotArray {
    private final int[] cur;
    private final List<int[]> snaps = new ArrayList<>();

    SnapshotArray(int length) {
        cur = new int[length];
    }

    void set(int index, int val) {
        cur[index] = val;
    }

    int snap() {
        snaps.add(cur.clone());
        return snaps.size() - 1;
    }

    int get(int index, int snapId) {
        return snaps.get(snapId)[index];
    }
}

class Solution {
    public int[] solve(int length, Op[] ops) {
        SnapshotArray arr = new SnapshotArray(length);
        List<Integer> out = new ArrayList<>();
        for (Op o : ops) {
            if (o.op.equals("set")) arr.set(o.a1, o.a2);
            else if (o.op.equals("snap")) out.add(arr.snap());
            else out.add(arr.get(o.a1, o.a2));
        }
        int[] r = new int[out.size()];
        for (int i = 0; i < r.length; i++) r[i] = out.get(i);
        return r;
    }
}
