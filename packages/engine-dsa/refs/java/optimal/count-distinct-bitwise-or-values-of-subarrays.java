import java.util.*;

class Solution {
    public int solve(int[] arr) {
        Set<Integer> all = new HashSet<>();
        Set<Integer> ending = new HashSet<>();
        for (int x : arr) {
            Set<Integer> next = new HashSet<>();
            next.add(x);
            for (int v : ending) next.add(v | x);
            all.addAll(next);
            ending = next;
        }
        return all.size();
    }
}
