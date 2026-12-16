import java.util.*;

class Solution {
    private int[] a;
    private int n;
    private int cap;

    public Solution(int cap) {
        this.cap = cap;
        a = new int[Math.max(cap, 0)];
        n = 0;
    }

    public void push(int x) {
        if (n < cap) a[n++] = x;
    }

    public int peek() {
        return n == 0 ? -1 : a[0];
    }

    public int pop() {
        if (n == 0) return -1;
        int v = a[0];
        for (int i = 1; i < n; i++) a[i - 1] = a[i];
        n--;
        return v;
    }

    public int size() {
        return n;
    }

    public boolean isEmpty() {
        return n == 0;
    }
}
