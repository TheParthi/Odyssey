import java.util.*;

class Solution {
    private final List<Integer> free = new ArrayList<>();

    public Solution(int max) {
        for (int n = 0; n < max; n++) free.add(n);
    }

    public int get() {
        if (free.isEmpty()) return -1;
        return free.remove(0);
    }

    public void release(int a1) {
        if (!free.contains(a1)) free.add(a1);
    }

    public boolean check(int a1) {
        return free.contains(a1);
    }
}
