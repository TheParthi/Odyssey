import java.util.*;

class Solution {
    public int[] solve(int[] pid, int[] ppid, int kill) {
        Map<Integer, List<Integer>> kids = new HashMap<>();
        for (int i = 0; i < pid.length; i++) kids.computeIfAbsent(ppid[i], z -> new ArrayList<>()).add(pid[i]);
        List<Integer> dead = new ArrayList<>();
        ArrayDeque<Integer> queue = new ArrayDeque<>();
        queue.add(kill);
        while (!queue.isEmpty()) {
            int x = queue.poll();
            dead.add(x);
            List<Integer> c = kids.get(x);
            if (c != null) queue.addAll(c);
        }
        int[] r = new int[dead.size()];
        for (int i = 0; i < r.length; i++) r[i] = dead.get(i);
        return r;
    }
}
