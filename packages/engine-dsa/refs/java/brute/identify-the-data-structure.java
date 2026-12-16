import java.util.*;

class Solution {
    public String solve(String[] operations, int[] values) {
        ArrayList<Integer> stack = new ArrayList<>(), queue = new ArrayList<>(), pool = new ArrayList<>();
        boolean isStack = true, isQueue = true, isMaxPq = true;
        for (int i = 0; i < operations.length; i++) {
            int x = values[i];
            if (operations[i].equals("INSERT")) {
                stack.add(x);
                queue.add(x);
                pool.add(x);
                continue;
            }
            if (isStack) isStack = !stack.isEmpty() && stack.remove(stack.size() - 1) == x;
            if (isQueue) isQueue = !queue.isEmpty() && queue.remove(0) == x;
            if (isMaxPq) {
                int best = -1;
                for (int k = 0; k < pool.size(); k++) {
                    if (best == -1 || pool.get(k) > pool.get(best)) best = k;
                }
                isMaxPq = best != -1 && pool.remove(best) == x;
            }
        }
        List<String> alive = new ArrayList<>();
        if (isStack) alive.add("STACK");
        if (isQueue) alive.add("QUEUE");
        if (isMaxPq) alive.add("MAX_PRIORITY_QUEUE");
        if (alive.isEmpty()) return "IMPOSSIBLE";
        if (alive.size() > 1) return "AMBIGUOUS";
        return alive.get(0);
    }
}
