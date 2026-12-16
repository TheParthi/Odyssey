import java.util.*;

class Solution {
    public int[] solve(Op[] ops) {
        int next = 1;
        PriorityQueue<Integer> heap = new PriorityQueue<>();
        Set<Integer> inHeap = new HashSet<>();
        List<Integer> out = new ArrayList<>();
        for (Op o : ops) {
            if (o.op.equals("pop")) {
                if (heap.isEmpty()) out.add(next++);
                else { int x = heap.poll(); inHeap.remove(x); out.add(x); }
            } else {
                int num = o.a1;
                if (num >= next || inHeap.contains(num)) continue;
                inHeap.add(num);
                heap.add(num);
            }
        }
        int[] r = new int[out.size()];
        for (int i = 0; i < r.length; i++) r[i] = out.get(i);
        return r;
    }
}
