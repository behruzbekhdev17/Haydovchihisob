#!/bin/bash
(while true; do python3 runbot.py; sleep 5; done) &

exec gunicorn config.wsgi:application --bind 0.0.0.0:$PORT