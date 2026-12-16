import java.util.*;

class Solution {
    private int[] a;

    public Solution() {
        a = new int[0];
    }

    public void push(int x) {
        int[] b = Arrays.copyOf(a, a.length + 1);
        b[a.length] = x;
        a = b;
    }

    public int top() {
        return a.length == 0 ? -1 : a[a.length - 1];
    }

    public int pop() {
        if (a.length == 0) return -1;
        int v = a[a.length - 1];
        a = Arrays.copyOf(a, a.length - 1);
        return v;
    }

    public int size() {
        return a.length;
    }

    public boolean isEmpty() {
        return a.length == 0;
    }
}
