import java.util.*;

class Solution {
    private final int size;
    private final int[] ring;
    private final boolean[] used;
    private int head = 0, count;

    public Solution(int max) {
        size = max;
        ring = new int[max];
        used = new boolean[max];
        for (int n = 0; n < max; n++) ring[n] = n;
        count = max;
    }

    public int get() {
        if (count == 0) return -1;
        int num = ring[head];
        head = (head + 1) % size;
        count--;
        used[num] = true;
        return num;
    }

    public void release(int a1) {
        if (used[a1]) {
            used[a1] = false;
            ring[(head + count) % size] = a1;
            count++;
        }
    }

    public boolean check(int a1) {
        return !used[a1];
    }
}
