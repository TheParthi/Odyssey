import java.util.*;

class Solution {
    public String solve(String[] operations, int[] values) {
        ArrayDeque<Integer> stack = new ArrayDeque<>();
        List<Integer> queue = new ArrayList<>();
        PriorityQueue<Integer> heap = new PriorityQueue<>(Collections.reverseOrder());
        int head = 0;
        boolean isStack = true, isQueue = true, isMaxPq = true;
        for (int i = 0; i < operations.length; i++) {
            int x = values[i];
            if (operations[i].equals("INSERT")) { stack.push(x); queue.add(x); heap.add(x); continue; }
            if (isStack) isStack = !stack.isEmpty() && stack.pop() == x;
            if (isQueue) { isQueue = head < queue.size() && queue.get(head) == x; head++; }
            if (isMaxPq) isMaxPq = !heap.isEmpty() && heap.poll() == x;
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
