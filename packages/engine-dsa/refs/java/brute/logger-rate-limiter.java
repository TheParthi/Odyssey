import java.util.*;

class BruteLogger {
    private final List<int[]> times = new ArrayList<>();
    private final List<String> msgs = new ArrayList<>();

    boolean shouldPrintMessage(int t, String msg) {
        for (int i = 0; i < msgs.size(); i++) {
            if (msgs.get(i).equals(msg) && t - times.get(i)[0] < 10) return false;
        }
        times.add(new int[] { t });
        msgs.add(msg);
        return true;
    }
}

class Solution {
    public boolean[] solve(Op[] ops) {
        BruteLogger logger = new BruteLogger();
        boolean[] out = new boolean[ops.length];
        for (int i = 0; i < ops.length; i++) out[i] = logger.shouldPrintMessage(ops[i].a0, ops[i].a1);
        return out;
    }
}
