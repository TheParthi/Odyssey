import java.util.*;

class Solution {
    public int solve(int[] plates) {
        List<ArrayList<Integer>> stacks = new ArrayList<>();
        int head = 0;
        int last = 0;
        for (int i = 0; i < plates.length; i++) {
            int x = plates[i];
            if (x < last) return i;
            int lo = head, hi = stacks.size();
            while (lo < hi) {
                int mid = (lo + hi) >>> 1;
                if (stacks.get(mid).get(0) < x) lo = mid + 1; else hi = mid;
            }
            if (lo == stacks.size()) {
                ArrayList<Integer> s = new ArrayList<>();
                s.add(x);
                stacks.add(s);
                continue;
            }
            ArrayList<Integer> target = stacks.get(lo);
            if (target.get(target.size() - 1) < x) {
                while (true) {
                    ArrayList<Integer> f = stacks.get(head);
                    if (f.get(f.size() - 1) >= x) break;
                    last = f.remove(f.size() - 1);
                    if (f.isEmpty()) head++;
                }
                lo = head;
            }
            stacks.get(lo).add(x);
        }
        return plates.length;
    }
}
